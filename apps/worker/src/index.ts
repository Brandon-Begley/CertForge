/**
 * CertForge background worker (ADR-0001, ADR-0004).
 *
 * Jobs: heartbeat (health shown in Administration), bundled pack sync at startup, daily maintenance, the
 * optional daily catalog check (new packs and updates),
 * and notifications: every five minutes the scheduler creates the reminders that are due, and each
 * delivery to a channel is its own job with retries. Jobs live in PostgreSQL via pg-boss, so they
 * survive restarts.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { join } from "node:path";
import { createLogger, loadOrCreateKey, type EncryptionKey } from "@certforge/core";
import { createPrismaClient, setSetting, syncBundledPacks } from "@certforge/database";
import { config } from "dotenv";
import { deliver } from "@certforge/notifications";
import { PgBoss } from "pg-boss";
import { checkCatalog } from "./catalog-check";
import { scheduleReminders } from "./reminders";

const rootEnv = resolve(import.meta.dirname, "../../../.env");
if (!process.env.DATABASE_URL && existsSync(rootEnv)) config({ path: rootEnv, quiet: true });

const log = createLogger("worker");
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  log.error("DATABASE_URL is not set");
  process.exit(1);
}
const PACKS_DIR = resolve(process.env.CERTFORGE_PACKS_DIR ?? "/app/certification-packs");
// Relative paths (local development) are relative to the repository root, like the web app's.
const DATA_DIR = resolve(import.meta.dirname, "../../..", process.env.CERTFORGE_DATA_DIR ?? "/data");
const BASE_URL = process.env.CERTFORGE_URL ?? "http://localhost:3000";

let cachedKey: EncryptionKey | null = null;
function encryptionKey(): EncryptionKey {
  if (cachedKey) return cachedKey;
  const keyFile = join(DATA_DIR, "secrets", "encryption.key");
  try {
    cachedKey = loadOrCreateKey({ envValue: process.env.CERTFORGE_ENCRYPTION_KEY, keyFile });
  } catch {
    // The web app may have created the file at the same moment; read it.
    cachedKey = loadOrCreateKey({ envValue: process.env.CERTFORGE_ENCRYPTION_KEY, keyFile });
  }
  return cachedKey;
}

const db = createPrismaClient(DATABASE_URL);
const boss = new PgBoss({ connectionString: DATABASE_URL, schema: "pgboss" });
boss.on("error", (error) => log.error("pg-boss error", { error }));

const QUEUES = {
  heartbeat: "system.heartbeat",
  maintenance: "system.maintenance",
  packSync: "packs.sync-bundled",
  catalogCheck: "packs.catalog-check",
  notifySchedule: "notify.schedule",
  notifyDeliver: "notify.deliver",
} as const;

async function notifySchedule() {
  const ids = await scheduleReminders(db, new Date());
  for (const deliveryId of ids) await boss.send(QUEUES.notifyDeliver, { deliveryId }, { singletonKey: deliveryId });
  if (ids.length) log.info("reminders queued", { deliveries: ids.length });
}

async function notifyDeliver(deliveryId: string) {
  const outcome = await deliver(db, { key: encryptionKey(), baseUrl: BASE_URL }, deliveryId);
  if (!outcome.ok) {
    log.warn("notification delivery failed", { deliveryId, retryable: outcome.retryable, error: outcome.error });
    // Throwing makes pg-boss retry with backoff; permanent failures are recorded and not retried.
    if (outcome.retryable) throw new Error(outcome.error ?? "delivery failed");
  }
}

async function heartbeat() {
  await setSetting(db, "worker_heartbeat", new Date().toISOString());
}

async function maintenance() {
  const now = new Date();
  const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: now } } });
  const verifications = await db.verification.deleteMany({ where: { expiresAt: { lt: now } } });
  log.info("maintenance done", { expiredSessions: sessions.count, expiredVerifications: verifications.count });
}

async function packSync() {
  const results = await syncBundledPacks(db, PACKS_DIR);
  for (const r of results) {
    if (!r.report.ok) log.warn("bundled pack rejected", { dir: r.dir, errors: r.report.errors.slice(0, 5) });
    else log.info("bundled pack checked", { dir: r.dir, action: r.result?.plan.action });
  }
}

async function catalogCheck() {
  const ids = await checkCatalog(db, process.env.CERTFORGE_CATALOG_URL, log);
  for (const deliveryId of ids) await boss.send(QUEUES.notifyDeliver, { deliveryId }, { singletonKey: deliveryId });
}

async function main() {
  await boss.start();
  for (const name of Object.values(QUEUES)) {
    await boss.createQueue(name, { retryLimit: 3, retryBackoff: true, retryDelay: 30 });
  }
  await boss.work(QUEUES.heartbeat, async () => heartbeat());
  await boss.work(QUEUES.maintenance, async () => maintenance());
  await boss.work(QUEUES.packSync, async () => packSync());
  await boss.work(QUEUES.catalogCheck, async () => catalogCheck());
  await boss.work(QUEUES.notifySchedule, async () => notifySchedule());
  await boss.work<{ deliveryId: string }>(QUEUES.notifyDeliver, async (jobs) => {
    for (const job of jobs) await notifyDeliver(job.data.deliveryId);
  });

  await boss.schedule(QUEUES.heartbeat, "* * * * *");
  await boss.schedule(QUEUES.maintenance, "17 3 * * *", null, { tz: "UTC" });
  await boss.schedule(QUEUES.notifySchedule, "*/5 * * * *");
  // Does nothing unless an administrator turned on the daily catalog check.
  await boss.schedule(QUEUES.catalogCheck, "41 4 * * *", null, { tz: "UTC" });
  // Install/update bundled packs on every start (singleton so parallel workers do not race).
  await boss.send(QUEUES.packSync, {}, { singletonKey: "startup" });

  await heartbeat();
  log.info("worker started", { packsDir: PACKS_DIR });
}

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  log.info("worker stopping", { signal });
  await boss.stop({ graceful: true, timeout: 20_000 }).catch(() => {});
  await db.$disconnect().catch(() => {});
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

main().catch((error) => {
  log.error("worker failed to start", { error });
  process.exit(1);
});
