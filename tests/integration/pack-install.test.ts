import { computeFileHashes, readPackDirectory, validatePack, type PackFiles } from "@certforge/certification-engine";
import { createPrismaClient, installPack, type Db } from "@certforge/database";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDatabase } from "../helpers/pg";

const FIXTURE = resolve(import.meta.dirname, "../fixtures/packs/example-cert/EX-100");
const enc = new TextEncoder();
const dec = new TextDecoder();

function variant(change: (files: PackFiles, json: (f: string) => any, put: (f: string, v: unknown) => void) => void) {
  const files: PackFiles = new Map(readPackDirectory(FIXTURE));
  const json = (f: string) => JSON.parse(dec.decode(files.get(f)!));
  const put = (f: string, v: unknown) => files.set(f, enc.encode(JSON.stringify(v)));
  change(files, json, put);
  const manifest = json("manifest.json");
  manifest.files = computeFileHashes(files);
  put("manifest.json", manifest);
  const report = validatePack(files);
  if (!report.ok) throw new Error(JSON.stringify(report.errors));
  return report.pack!;
}

let db: Db;
let stop: () => Promise<void>;

beforeAll(async () => {
  const t = await startTestDatabase();
  stop = t.stop;
  db = createPrismaClient(t.url);
});
afterAll(async () => {
  await db?.$disconnect();
  await stop?.();
});

describe("installing and updating packs", () => {
  it("preserves learner progress on update, retires removed objectives, and never merges exam codes", async () => {
    const v1 = validatePack(readPackDirectory(FIXTURE)).pack!;
    const first = await installPack(db, v1, "bundled");
    expect(first.plan.action).toBe("install");
    const packRowId = first.packRowId!;

    // A learner makes progress on A.1 and B.1
    const user = await db.user.create({ data: { id: "u1", name: "U", email: "u@example.test" } });
    const enrollment = await db.enrollment.create({ data: { userId: user.id, packRowId } });
    const objectives = await db.objective.findMany({ where: { packRowId } });
    const byKey = new Map(objectives.map((o) => [o.key, o]));
    await db.objectiveProgress.create({ data: { enrollmentId: enrollment.id, objectiveId: byKey.get("A.1")!.id, status: "completed" } });
    await db.objectiveProgress.create({ data: { enrollmentId: enrollment.id, objectiveId: byKey.get("B.1")!.id, status: "in_progress" } });

    // Re-installing identical content is a no-op
    expect((await installPack(db, v1, "bundled")).plan.action).toBe("unchanged");

    // v1.1: B.1 removed and replaced by B.2, A.1 retitled
    const v11 = variant((_, json, put) => {
      const m = json("manifest.json");
      m.version = "1.1.0";
      put("manifest.json", m);
      const o = json("objectives.json");
      o.domains[0].objectives[0].title = "Describe alpha widgets (revised)";
      o.domains[1].objectives = [{ id: "B.2", title: "Operate beta gadgets safely", verification: { status: "verified" } }];
      o.learningPaths = [{ id: "default", title: "Default", objectiveIds: ["A.1", "A.2", "B.2"] }];
      put("objectives.json", o);
      const q = json("questions.json");
      q.items[2].objectiveIds = ["B.2"];
      put("questions.json", q);
    });
    const update = await installPack(db, v11, "bundled");
    expect(update.plan.action).toBe("update");
    expect(update.packRowId).toBe(packRowId);

    const a1 = await db.objective.findUnique({ where: { packRowId_key: { packRowId, key: "A.1" } }, include: { progress: true } });
    expect(a1!.title).toBe("Describe alpha widgets (revised)");
    expect(a1!.id).toBe(byKey.get("A.1")!.id); // same row → progress kept
    expect(a1!.progress[0]!.status).toBe("completed");

    const b1 = await db.objective.findUnique({ where: { packRowId_key: { packRowId, key: "B.1" } }, include: { progress: true } });
    expect(b1!.retiredAt).not.toBeNull(); // retired, not deleted
    expect(b1!.progress).toHaveLength(1); // history kept

    // Downgrades are refused
    expect((await installPack(db, v1, "bundled")).plan.action).toBe("refused");

    // A different exam code becomes a separate certification row with no shared progress
    const otherExam = variant((_, json, put) => {
      const m = json("manifest.json");
      m.exam.code = "EX-200";
      put("manifest.json", m);
    });
    const other = await installPack(db, otherExam, "bundled");
    expect(other.plan.action).toBe("install");
    expect(other.packRowId).not.toBe(packRowId);
    const otherProgress = await db.objectiveProgress.count({ where: { objective: { packRowId: other.packRowId! } } });
    expect(otherProgress).toBe(0);
  });
  it("installs resources linked to objectives, and retires dropped ones without losing progress", async () => {
    const res = (items: unknown[]) => ({ items });
    const r = (id: string, objectiveIds: string[]) => ({ id, title: `Video ${id}`, provider: "Example", url: `https://example.test/${id}`, format: "video", cost: "free", objectiveIds, verifiedAt: "2026-12-17" });
    const withRes = variant((_, json, put) => {
      const m = json("manifest.json");
      m.id = "resource-test";
      put("manifest.json", m);
      put("resources.json", res([r("r1", ["A.1"]), r("r2", ["A.1", "B.1"]), r("general", [])]));
    });
    const installed = await installPack(db, withRes, "bundled");
    const packRowId = installed.packRowId!;
    const rows = await db.packResource.findMany({ where: { packRowId }, include: { objectives: { include: { objective: true } } }, orderBy: { sortOrder: "asc" } });
    expect(rows.map((x) => x.key)).toEqual(["r1", "r2", "general"]);
    expect(rows[1]!.objectives.map((o) => o.objective.key).sort()).toEqual(["A.1", "B.1"]);
    expect(rows[2]!.objectives).toHaveLength(0);

    const user = await db.user.create({ data: { id: "u-res", name: "R", email: "r@example.test" } });
    const enrollment = await db.enrollment.create({ data: { userId: user.id, packRowId } });
    await db.resourceProgress.create({ data: { enrollmentId: enrollment.id, resourceId: rows[0]!.id } });

    // v1.1 drops r1 and relinks r2 to A.1 only.
    const v11 = variant((_, json, put) => {
      const m = json("manifest.json");
      m.id = "resource-test";
      m.version = "1.1.0";
      put("manifest.json", m);
      put("resources.json", res([r("r2", ["A.1"]), r("general", [])]));
    });
    expect((await installPack(db, v11, "bundled")).plan.action).toBe("update");
    const after = await db.packResource.findMany({ where: { packRowId }, include: { objectives: { include: { objective: true } } } });
    const byKey = new Map(after.map((x) => [x.key, x]));
    expect(byKey.get("r1")!.retiredAt).not.toBeNull();
    expect(byKey.get("r2")!.retiredAt).toBeNull();
    expect(byKey.get("r2")!.objectives.map((o) => o.objective.key)).toEqual(["A.1"]);
    expect(await db.resourceProgress.count({ where: { enrollmentId: enrollment.id } })).toBe(1);
  });

  it("installs lessons and questions (answers kept server-side), and retires dropped questions without losing attempts", async () => {
    const v1 = variant((_, json, put) => {
      const m = json("manifest.json");
      m.id = "content-test";
      put("manifest.json", m);
    });
    const packRowId = (await installPack(db, v1, "bundled")).packRowId!;
    const lessons = await db.packLesson.findMany({ where: { packRowId }, include: { objectives: { include: { objective: true } } } });
    expect(lessons).toHaveLength(1);
    expect(lessons[0]!.markdown.length).toBeGreaterThan(20);
    expect(lessons[0]!.origin).toBe("original");
    expect(lessons[0]!.objectives.map((o) => o.objective.key)).toEqual(["A.1"]);

    const questions = await db.packQuestion.findMany({ where: { packRowId }, include: { objectives: { include: { objective: true } } }, orderBy: { key: "asc" } });
    expect(questions.map((q) => q.key)).toEqual(["exq-001", "exq-002", "exq-003"]);
    // Sub-objective links resolve to the sub-objective row.
    expect(questions[1]!.objectives.map((o) => o.objective.key)).toEqual(["A.2.a"]);
    expect((questions[0]!.data as { answer?: unknown }).answer).toBeDefined();

    const user = await db.user.create({ data: { id: "u-q", name: "Q", email: "q@example.test" } });
    const enrollment = await db.enrollment.create({ data: { userId: user.id, packRowId } });
    await db.questionAttempt.create({ data: { enrollmentId: enrollment.id, questionId: questions[0]!.id, revision: 1, score: 1, correct: true, response: {} } });

    const v11 = variant((_, json, put) => {
      const m = json("manifest.json");
      m.id = "content-test";
      m.version = "1.1.0";
      put("manifest.json", m);
      const q = json("questions.json");
      q.items = q.items.filter((x: { id: string }) => x.id !== "exq-001");
      put("questions.json", q);
      const a = json("assessments.json");
      a.items[0].selection.questionIds = ["exq-002", "exq-003"];
      a.items[0].questionCount = 2;
      put("assessments.json", a);
    });
    await installPack(db, v11, "bundled");
    const retired = await db.packQuestion.findFirstOrThrow({ where: { packRowId, key: "exq-001" } });
    expect(retired.retiredAt).not.toBeNull();
    expect(await db.questionAttempt.count({ where: { enrollmentId: enrollment.id } })).toBe(1);
  });
});
