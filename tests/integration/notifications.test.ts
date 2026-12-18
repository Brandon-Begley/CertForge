import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { readPackDirectory, validatePack } from "@certforge/certification-engine";
import { keyFromBytes } from "@certforge/core";
import { createPrismaClient, installPack, type Db } from "@certforge/database";
import { deliver, sealConfig, type HttpRequest, type Transport } from "@certforge/notifications";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { scheduleReminders } from "../../apps/worker/src/reminders";
import { startTestDatabase } from "../helpers/pg";

const FIXTURE = resolve(import.meta.dirname, "../fixtures/packs/example-cert/EX-100");
const key = keyFromBytes(randomBytes(32));
const baseUrl = "https://certforge.example";

let db: Db;
let stop: () => Promise<void>;
let userId: string;
let channelId: string;

beforeAll(async () => {
  const t = await startTestDatabase();
  stop = t.stop;
  db = createPrismaClient(t.url);
  const installed = await installPack(db, validatePack(readPackDirectory(FIXTURE)).pack!, "bundled");
  const user = await db.user.create({ data: { id: "u1", name: "Rae", email: "rae@example.test" } });
  userId = user.id;
  const enrollment = await db.enrollment.create({ data: { userId, packRowId: installed.packRowId!, targetExamDate: new Date("2026-12-27") } });
  await db.userProfile.create({
    data: {
      userId,
      timezone: "UTC",
      dailyStudyMinutes: 30,
      onboardingCompletedAt: new Date(),
      activeEnrollmentId: enrollment.id,
      notificationPrefs: { dailyReminder: true, weeklySummary: false, examCountdown: true, reminderTime: "09:00" },
    },
  });
  const channel = await db.notificationChannel.create({
    data: { userId, kind: "webhook", label: "Hook", secret: sealConfig({ url: "https://hooks.example/x" }, key), hint: "hooks.example" },
  });
  channelId = channel.id;
});

afterAll(async () => {
  await db?.$disconnect();
  await stop?.();
});

describe("reminders", () => {
  // 2026-12-20 09:10 UTC: reminder time has passed, exam is 7 days away, nothing studied today.
  const now = new Date("2026-12-20T09:10:00Z");

  it("creates the due reminders once per day, with one delivery per enabled channel", async () => {
    const ids = await scheduleReminders(db, now);
    expect(ids).toHaveLength(2);
    const inbox = await db.notification.findMany({ where: { userId }, orderBy: { kind: "asc" } });
    expect(inbox.map((n) => n.kind)).toEqual(["daily_reminder", "exam_countdown"]);
    expect(inbox[0]!.body).toContain("0 of 30 minutes");
    expect(inbox[1]!.title).toBe("7 days until your Example Certification exam");
    // Running again in the same window sends nothing new.
    expect(await scheduleReminders(db, new Date("2026-12-20T09:15:00Z"))).toEqual([]);
  });

  it("does not remind before the chosen time", async () => {
    expect(await scheduleReminders(db, new Date("2026-12-21T08:55:00Z"))).toEqual([]);
  });

  it("delivers through the channel and records the result without secrets", async () => {
    const sent: HttpRequest[] = [];
    const ok: Transport = async (r) => (sent.push(r), { status: 204, body: "" });
    const [first, second] = await db.notificationDelivery.findMany({ where: { channelId }, orderBy: { createdAt: "asc" } });

    expect(await deliver(db, { key, baseUrl, transport: ok }, first!.id)).toEqual({ ok: true, retryable: false });
    expect(sent[0]!.url).toBe("https://hooks.example/x");
    expect(JSON.parse(String(sent[0]!.body)).url).toBe("https://certforge.example/dashboard");
    expect((await db.notificationDelivery.findUnique({ where: { id: first!.id } }))!.status).toBe("sent");
    expect((await db.notificationChannel.findUnique({ where: { id: channelId } }))!.lastSuccessAt).not.toBeNull();

    const failing: Transport = async () => ({ status: 503, body: "busy token=abc123" });
    const outcome = await deliver(db, { key, baseUrl, transport: failing }, second!.id);
    expect(outcome).toMatchObject({ ok: false, retryable: true });
    const row = await db.notificationDelivery.findUnique({ where: { id: second!.id } });
    expect(row!.status).toBe("failed");
    expect(row!.error).toContain("503");
    expect(row!.error).not.toContain("abc123");
  });

  it("refuses to send for real during tests", async () => {
    const n = await db.notification.create({ data: { userId, kind: "test", title: "t", body: "b" } });
    const d = await db.notificationDelivery.create({ data: { notificationId: n.id, channelId } });
    expect(await deliver(db, { key, baseUrl }, d.id)).toMatchObject({ ok: false, error: "Delivery is disabled in tests" });
  });
});
