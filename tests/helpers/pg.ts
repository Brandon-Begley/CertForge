/** Throwaway PostgreSQL for integration tests (embedded-postgres, random port, deleted afterwards). */
import EmbeddedPostgres from "embedded-postgres";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export async function startTestDatabase() {
  const dir = mkdtempSync(join(tmpdir(), "certforge-it-"));
  const port = 55000 + Math.floor(Math.random() * 2000);
  const pg = new EmbeddedPostgres({ databaseDir: join(dir, "pg"), initdbFlags: ["--encoding=UTF8", "--locale=C"], user: "it", password: "it", port, persistent: false, onLog: () => {} });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("certforge_it");
  const url = `postgresql://it:it@127.0.0.1:${port}/certforge_it`;
  execSync("pnpm exec prisma migrate deploy", { cwd: resolve(import.meta.dirname, "../../packages/database"), env: { ...process.env, DATABASE_URL: url }, stdio: "ignore" });
  return {
    url,
    async stop() {
      await pg.stop();
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
