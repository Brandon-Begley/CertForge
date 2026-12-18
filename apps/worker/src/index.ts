/**
 * CertForge background worker (ADR-0001, ADR-0004).
 *
 * Phase 1 jobs: heartbeat (health shown in Administration), bundled pack sync at startup, and daily
 * maintenance. Notification delivery, readiness snapshots and resource health checks are added in later
 * phases as further queues. Jobs live in PostgreSQL via pg-boss, so they survive restarts.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createLogger } from "@certforge/core";
import { createPrismaClient, setSetting, syncBundledPacks } from "@certforge/database";
import { config } from "dotenv";
import { PgBoss } from "pg-boss";

const rootEnv = resolve(import.meta.dirname, "../../../.env");
if (!process.env.DATABASE_URL && existsSync(rootEnv)) config({ path: rootEnv, quiet: true });

const log = createLogger("worker");
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  log.error("DATABASE_URL is not set");
  process.exit(1);
}
const PACKS_DIR = resolve(process.env.CERTFORGE_PACKS_DIR ?? "/app/certification-packs");

const db = createPrismaClient(DATABASE_URL);
const boss = new PgBoss({ connectionString: DATABASE_URL, schema: "pgboss" });
boss.on("error", (error) => log.error("pg-boss error", { error }));

const QUEUES = {
  heartbeat: "system.heartbeat",
  maintenance: "system.maintenance",
  packSync: "packs.sync-bundled",
} as const;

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

async function main() {
  await boss.start();
  for (const name of Object.values(QUEUES)) {
    await boss.createQueue(name, { retryLimit: 3, retryBackoff: true, retryDelay: 30 });
  }
  await boss.work(QUEUES.heartbeat, async () => heartbeat());
  await boss.work(QUEUES.maintenance, async () => maintenance());
  await boss.work(QUEUES.packSync, async () => packSync());

  await boss.schedule(QUEUES.heartbeat, "* * * * *");
  await boss.schedule(QUEUES.maintenance, "17 3 * * *", null, { tz: "UTC" });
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
