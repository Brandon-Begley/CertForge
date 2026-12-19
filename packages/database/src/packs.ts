/**
 * Applying certification pack install plans to the database (one transaction per pack).
 * Validation and planning happen in @certforge/certification-engine; this module only persists.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { coverageReport, loadPack, planInstall, type InstallPlan, type ParsedPack, type ValidationReport } from "@certforge/certification-engine";
import type { Db } from "./client";

export type PackSourceKind = "bundled" | "upload" | "registry";

export interface InstallResult {
  plan: InstallPlan;
  packRowId?: string;
}

async function installedState(db: Db, packId: string, examCode: string) {
  const row = await db.certificationPack.findUnique({
    where: { packId_examCode: { packId, examCode } },
    include: { domains: { where: { retiredAt: null }, select: { key: true } }, objectives: { where: { retiredAt: null }, select: { key: true } } },
  });
  if (!row) return null;
  return { row, state: { version: row.version, checksum: row.checksum, domainIds: row.domains.map((d) => d.key), objectiveIds: row.objectives.map((o) => o.key) } };
}

export async function installPack(db: Db, pack: ParsedPack, source: PackSourceKind, warnings: unknown[] = [], options: { allowDowngrade?: boolean } = {}): Promise<InstallResult> {
  const { manifest } = pack;
  const existing = await installedState(db, manifest.id, manifest.exam.code);
  const plan = planInstall(pack, existing?.state ?? null, options);
  if (plan.action === "unchanged" || plan.action === "refused") return { plan, packRowId: existing?.row.id };

  const coverage = coverageReport(pack);
  const packRowId = await db.$transaction(async (tx) => {
    const data = {
      name: manifest.name,
      vendorName: manifest.vendor.name,
      version: manifest.version,
      checksum: pack.checksum,
      manifest: manifest as never,
      attribution: pack.attribution as never,
      learningPaths: pack.objectives.learningPaths as never,
      coverage: coverage as never,
      warnings: warnings as never,
      source,
    };
    const row = await tx.certificationPack.upsert({
      where: { packId_examCode: { packId: manifest.id, examCode: manifest.exam.code } },
      create: { packId: manifest.id, examCode: manifest.exam.code, ...data },
      update: data,
    });

    const domainIdByKey = new Map<string, string>();
    for (const [i, d] of pack.objectives.domains.entries()) {
      const dom = await tx.domain.upsert({
        where: { packRowId_key: { packRowId: row.id, key: d.id } },
        create: { packRowId: row.id, key: d.id, title: d.title, weight: d.weight, sortOrder: i },
        update: { title: d.title, weight: d.weight, sortOrder: i, retiredAt: null },
      });
      domainIdByKey.set(d.id, dom.id);
    }

    const objectiveIdByKey = new Map<string, string>();
    let order = 0;
    for (const d of pack.objectives.domains) {
      const domainId = domainIdByKey.get(d.id)!;
      for (const o of d.objectives) {
        const verification = o.verification.status;
        const parent = await tx.objective.upsert({
          where: { packRowId_key: { packRowId: row.id, key: o.id } },
          create: { packRowId: row.id, domainId, key: o.id, title: o.title, summary: o.summary ?? null, sortOrder: order++, verification },
          update: { domainId, title: o.title, summary: o.summary ?? null, sortOrder: order - 1, verification, parentId: null, retiredAt: null },
        });
        objectiveIdByKey.set(o.id, parent.id);
        for (const c of o.children) {
          const child = await tx.objective.upsert({
            where: { packRowId_key: { packRowId: row.id, key: c.id } },
            create: { packRowId: row.id, domainId, parentId: parent.id, key: c.id, title: c.title, sortOrder: order++, verification },
            update: { domainId, parentId: parent.id, title: c.title, sortOrder: order - 1, verification, retiredAt: null },
          });
          objectiveIdByKey.set(c.id, child.id);
        }
      }
    }

    // Resources: upsert by stable id, relink objectives, retire (never delete) ones the pack dropped so a
    // learner's "watched" marks survive a pack update.
    const keptResources: string[] = [];
    for (const [i, r] of pack.resources.entries()) {
      const data = {
        title: r.title,
        provider: r.provider,
        url: r.url,
        format: r.format,
        cost: r.cost,
        difficulty: r.difficulty ?? null,
        estimatedMinutes: r.estimatedMinutes ?? null,
        embedYoutubeId: r.embed?.kind === "youtube" ? r.embed.id : null,
        notes: r.notes ?? null,
        verifiedAt: new Date(`${r.verifiedAt}T00:00:00Z`),
        sortOrder: i,
        retiredAt: null,
      };
      const res = await tx.packResource.upsert({
        where: { packRowId_key: { packRowId: row.id, key: r.id } },
        create: { packRowId: row.id, key: r.id, ...data },
        update: data,
      });
      keptResources.push(r.id);
      await tx.resourceObjective.deleteMany({ where: { resourceId: res.id } });
      const links = r.objectiveIds.map((k) => objectiveIdByKey.get(k)).filter((id): id is string => !!id);
      if (links.length) await tx.resourceObjective.createMany({ data: links.map((objectiveId) => ({ resourceId: res.id, objectiveId })) });
    }
    await tx.packResource.updateMany({ where: { packRowId: row.id, key: { notIn: keptResources }, retiredAt: null }, data: { retiredAt: new Date() } });

    // Lessons (Markdown body stored raw; rendered and sanitized at view time).
    const keptLessons: string[] = [];
    for (const [i, l] of pack.lessons.entries()) {
      const data = {
        revision: l.revision,
        title: l.title,
        markdown: pack.lessonBodies.get(l.file) ?? "",
        estimatedMinutes: l.estimatedMinutes,
        reviewStatus: l.reviewStatus,
        origin: l.origin,
        sortOrder: i,
        retiredAt: l.reviewStatus === "retired" ? new Date() : null,
      };
      const les = await tx.packLesson.upsert({ where: { packRowId_key: { packRowId: row.id, key: l.id } }, create: { packRowId: row.id, key: l.id, ...data }, update: data });
      keptLessons.push(l.id);
      await tx.lessonObjective.deleteMany({ where: { lessonId: les.id } });
      const links = l.objectiveIds.map((k) => objectiveIdByKey.get(k)).filter((id): id is string => !!id);
      if (links.length) await tx.lessonObjective.createMany({ data: links.map((objectiveId) => ({ lessonId: les.id, objectiveId })) });
    }
    await tx.packLesson.updateMany({ where: { packRowId: row.id, key: { notIn: keptLessons }, retiredAt: null }, data: { retiredAt: new Date() } });

    // First install of this pack's questions and flashcards: insert in bulk (thousands of single upserts
    // made first-run setup slow). Later updates take the per-item path below, which handles changes.
    const freshQuestions = pack.questions.length > 0 && (await tx.packQuestion.count({ where: { packRowId: row.id } })) === 0;
    if (freshQuestions) {
      const rows = await tx.packQuestion.createManyAndReturn({
        data: pack.questions.map((q) => ({
          packRowId: row.id,
          key: q.id,
          revision: q.revision,
          type: q.type,
          difficulty: q.difficulty,
          reviewStatus: q.reviewStatus,
          origin: q.origin,
          data: q as never,
          retiredAt: q.reviewStatus === "retired" ? new Date() : null,
        })),
        select: { id: true, key: true },
      });
      const idByKey = new Map(rows.map((r) => [r.key, r.id]));
      const links = pack.questions.flatMap((q) =>
        q.objectiveIds.map((k) => objectiveIdByKey.get(k)).filter((id): id is string => !!id).map((objectiveId) => ({ questionId: idByKey.get(q.id)!, objectiveId })),
      );
      if (links.length) await tx.questionObjective.createMany({ data: links, skipDuplicates: true });
    }
    const freshCards = pack.flashcards.length > 0 && (await tx.packFlashcard.count({ where: { packRowId: row.id } })) === 0;
    if (freshCards) {
      const rows = await tx.packFlashcard.createManyAndReturn({
        data: pack.flashcards.map((f, i) => ({
          packRowId: row.id,
          key: f.id,
          revision: f.revision,
          front: f.front,
          back: f.back,
          reviewStatus: f.reviewStatus,
          origin: f.origin,
          tags: f.tags,
          sortOrder: i,
          retiredAt: f.reviewStatus === "retired" ? new Date() : null,
        })),
        select: { id: true, key: true },
      });
      const idByKey = new Map(rows.map((r) => [r.key, r.id]));
      const links = pack.flashcards.flatMap((f) =>
        f.objectiveIds.map((k) => objectiveIdByKey.get(k)).filter((id): id is string => !!id).map((objectiveId) => ({ flashcardId: idByKey.get(f.id)!, objectiveId })),
      );
      if (links.length) await tx.flashcardObjective.createMany({ data: links, skipDuplicates: true });
    }

    // Questions: the full item (with its answer) is stored server-side only.
    const keptQuestions: string[] = freshQuestions ? pack.questions.map((q) => q.id) : [];
    for (const q of freshQuestions ? [] : pack.questions) {
      const data = {
        revision: q.revision,
        type: q.type,
        difficulty: q.difficulty,
        reviewStatus: q.reviewStatus,
        origin: q.origin,
        data: q as never,
        retiredAt: q.reviewStatus === "retired" ? new Date() : null,
      };
      const row2 = await tx.packQuestion.upsert({ where: { packRowId_key: { packRowId: row.id, key: q.id } }, create: { packRowId: row.id, key: q.id, ...data }, update: data });
      keptQuestions.push(q.id);
      await tx.questionObjective.deleteMany({ where: { questionId: row2.id } });
      const links = q.objectiveIds.map((k) => objectiveIdByKey.get(k)).filter((id): id is string => !!id);
      if (links.length) await tx.questionObjective.createMany({ data: links.map((objectiveId) => ({ questionId: row2.id, objectiveId })) });
    }
    await tx.packQuestion.updateMany({ where: { packRowId: row.id, key: { notIn: keptQuestions }, retiredAt: null }, data: { retiredAt: new Date() } });

    // Flashcards.
    const keptCards: string[] = freshCards ? pack.flashcards.map((f) => f.id) : [];
    for (const [i, f] of (freshCards ? [] : pack.flashcards).entries()) {
      const data = {
        revision: f.revision,
        front: f.front,
        back: f.back,
        reviewStatus: f.reviewStatus,
        origin: f.origin,
        tags: f.tags,
        sortOrder: i,
        retiredAt: f.reviewStatus === "retired" ? new Date() : null,
      };
      const card = await tx.packFlashcard.upsert({ where: { packRowId_key: { packRowId: row.id, key: f.id } }, create: { packRowId: row.id, key: f.id, ...data }, update: data });
      keptCards.push(f.id);
      await tx.flashcardObjective.deleteMany({ where: { flashcardId: card.id } });
      const links = f.objectiveIds.map((k) => objectiveIdByKey.get(k)).filter((id): id is string => !!id);
      if (links.length) await tx.flashcardObjective.createMany({ data: links.map((objectiveId) => ({ flashcardId: card.id, objectiveId })) });
    }
    await tx.packFlashcard.updateMany({ where: { packRowId: row.id, key: { notIn: keptCards }, retiredAt: null }, data: { retiredAt: new Date() } });

    // Glossary.
    const keptTerms: string[] = [];
    for (const g of pack.glossary) {
      const data = { term: g.term, aliases: g.aliases, definition: g.definition, objectiveKeys: g.objectiveIds, reviewStatus: g.reviewStatus, origin: g.origin, retiredAt: g.reviewStatus === "retired" ? new Date() : null };
      await tx.glossaryTerm.upsert({ where: { packRowId_key: { packRowId: row.id, key: g.id } }, create: { packRowId: row.id, key: g.id, ...data }, update: data });
      keptTerms.push(g.id);
    }
    await tx.glossaryTerm.updateMany({ where: { packRowId: row.id, key: { notIn: keptTerms }, retiredAt: null }, data: { retiredAt: new Date() } });

    // Drills (labs). Params were validated against their lab type by the engine.
    const keptLabs: string[] = [];
    for (const [i, l] of pack.labs.entries()) {
      const data = {
        title: l.title,
        labType: l.labType,
        objectiveKeys: l.objectiveIds,
        difficulty: l.difficulty,
        instructions: l.instructions ?? null,
        params: l.params as object,
        reviewStatus: l.reviewStatus,
        sortOrder: i,
        retiredAt: l.reviewStatus === "retired" ? new Date() : null,
      };
      await tx.lab.upsert({ where: { packRowId_key: { packRowId: row.id, key: l.id } }, create: { packRowId: row.id, key: l.id, ...data }, update: data });
      keptLabs.push(l.id);
    }
    await tx.lab.updateMany({ where: { packRowId: row.id, key: { notIn: keptLabs }, retiredAt: null }, data: { retiredAt: new Date() } });

    if (plan.action === "update") {
      const now = new Date();
      if (plan.domains.retired.length) {
        await tx.domain.updateMany({ where: { packRowId: row.id, key: { in: plan.domains.retired } }, data: { retiredAt: now } });
      }
      if (plan.objectives.retired.length) {
        await tx.objective.updateMany({ where: { packRowId: row.id, key: { in: plan.objectives.retired } }, data: { retiredAt: now } });
      }
    }
    return row.id;
  }, { timeout: 60_000 });

  return { plan, packRowId };
}

export interface BundledSyncEntry {
  dir: string;
  report: Pick<ValidationReport, "ok" | "errors" | "warnings">;
  result?: InstallResult;
}

/** Find pack directories (containing manifest.json) up to two levels below `root`. */
export function findPackDirectories(root: string): string[] {
  if (!existsSync(root)) return [];
  const out: string[] = [];
  const visit = (dir: string, depth: number) => {
    if (existsSync(join(dir, "manifest.json"))) {
      out.push(dir);
      return;
    }
    if (depth >= 2) return;
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (!name.startsWith(".") && statSync(full).isDirectory()) visit(full, depth + 1);
    }
  };
  visit(root, 0);
  return out.sort();
}

/** Validate and install/update every bundled pack. Invalid packs are reported, never partially installed. */
export async function syncBundledPacks(db: Db, root: string): Promise<BundledSyncEntry[]> {
  const results: BundledSyncEntry[] = [];
  for (const dir of findPackDirectories(root)) {
    const report = loadPack({ dir });
    if (!report.ok || !report.pack) {
      results.push({ dir, report: { ok: false, errors: report.errors, warnings: report.warnings } });
      continue;
    }
    const result = await installPack(db, report.pack, "bundled", report.warnings);
    results.push({ dir, report: { ok: true, errors: [], warnings: report.warnings }, result });
  }
  return results;
}
