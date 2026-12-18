/**
 * End-to-end test runner. Creates a throwaway PostgreSQL (embedded), applies migrations, starts the
 * production build of the web app on 127.0.0.1:3100 with test configuration, runs Playwright, then
 * tears everything down. Nothing touches your development database.
 *
 *   pnpm --filter @certforge/web build && pnpm test:e2e
 */
import EmbeddedPostgres from "embedded-postgres";
import { execSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const work = mkdtempSync(join(tmpdir(), "certforge-e2e-"));
const port = 54330 + Math.floor(Math.random() * 500);
const pg = new EmbeddedPostgres({ databaseDir: join(work, "pg"), initdbFlags: ["--encoding=UTF8", "--locale=C"], user: "e2e", password: "e2e", port, persistent: false, onLog: () => {} });

// Bundle two packs (Network+ and the synthetic test certification) to prove multi-certification support.
const packsDir = join(work, "packs");
cpSync(join(root, "certification-packs"), packsDir, { recursive: true });
cpSync(join(root, "tests/fixtures/packs/example-cert"), join(packsDir, "example-cert"), { recursive: true });

const env = {
  ...process.env,
  NODE_ENV: "production",
  NEXT_TELEMETRY_DISABLED: "1",
  DATABASE_URL: `postgresql://e2e:e2e@127.0.0.1:${port}/certforge_e2e`,
  CERTFORGE_URL: "http://127.0.0.1:3100",
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
  CERTFORGE_DATA_DIR: join(work, "data"),
  CERTFORGE_PACKS_DIR: packsDir,
  E2E_BASE_URL: "http://127.0.0.1:3100",
};

let server: ReturnType<typeof spawn> | null = null;
let code = 1;
try {
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("certforge_e2e");
  execSync("pnpm exec prisma migrate deploy", { cwd: join(root, "packages/database"), env, stdio: "inherit" });

  // Run the standalone server exactly as the container image does (static assets copied alongside).
  const web = join(root, "apps/web");
  const standalone = join(web, ".next/standalone/apps/web");
  if (!existsSync(join(standalone, "server.js"))) throw new Error("No standalone build found. Run `pnpm --filter @certforge/web build` first.");
  cpSync(join(web, ".next/static"), join(standalone, ".next/static"), { recursive: true });
  if (existsSync(join(web, "public"))) cpSync(join(web, "public"), join(standalone, "public"), { recursive: true });
  server = spawn(process.execPath, ["server.js"], { cwd: standalone, env: { ...env, PORT: "3100", HOSTNAME: "127.0.0.1" }, stdio: ["ignore", "inherit", "inherit"] });
  let exited = false;
  server.on("exit", () => (exited = true));
  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      const res = await fetch("http://127.0.0.1:3100/api/health");
      if (res.ok) break;
    } catch {}
    if (exited) throw new Error("web server exited (did you run `pnpm --filter @certforge/web build`?)");
    if (Date.now() > deadline) throw new Error("web server did not become healthy");
    await new Promise((r) => setTimeout(r, 500));
  }
  const args = process.argv.slice(2).join(" ");
  try {
    execSync(`pnpm exec playwright test ${args}`, { cwd: join(root, "apps/web"), env, stdio: "inherit" });
    code = 0;
  } catch {
    code = 1;
  }
} finally {
  if (server?.pid) {
    try {
      server.kill("SIGTERM");
    } catch {
      // already exited
    }
  }
  await pg.stop().catch(() => {});
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(code);
