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
import { computeFileHashes, readPackDirectory } from "@certforge/certification-engine";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { buildCatalog } from "./build-catalog";

const root = resolve(import.meta.dirname, "..");
const work = mkdtempSync(join(tmpdir(), "certforge-e2e-"));
const port = 54330 + Math.floor(Math.random() * 500);
const pg = new EmbeddedPostgres({ databaseDir: join(work, "pg"), initdbFlags: ["--encoding=UTF8", "--locale=C"], user: "e2e", password: "e2e", port, persistent: false, onLog: () => {} });

// Bundle two packs (Network+ and the synthetic test certification) to prove multi-certification support.
const packsDir = join(work, "packs");
cpSync(join(root, "certification-packs"), packsDir, { recursive: true });
cpSync(join(root, "tests/fixtures/packs/example-cert"), join(packsDir, "example-cert"), { recursive: true });

// A pack catalog served over loopback HTTP: one installable pack (a renamed copy of the test certification)
// and one entry whose checksum is wrong, which must be refused.
const catalogSrc = join(work, "catalog-src", "catalog-example", "CX-100");
cpSync(join(root, "tests/fixtures/packs/example-cert/EX-100"), catalogSrc, { recursive: true });
const manifestPath = join(catalogSrc, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.id = "catalog-example";
manifest.name = "Catalog Example Certification";
manifest.exam.code = "CX-100";
writeFileSync(manifestPath, JSON.stringify(manifest));
manifest.files = computeFileHashes(readPackDirectory(catalogSrc));
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
const catalogOut = join(work, "catalog");
const index = buildCatalog(join(work, "catalog-src"), catalogOut, "E2E test catalog");
index.packs.push({ ...index.packs[0]!, id: "tampered-example", name: "Tampered Example", archive: { ...index.packs[0]!.archive, sha256: "0".repeat(64) } });
writeFileSync(join(catalogOut, "index.json"), JSON.stringify(index));
const catalogServer = createServer((req, res) => {
  const path = join(catalogOut, decodeURIComponent((req.url ?? "/").split("?")[0]!).replace(/\.\./g, ""));
  if (!path.startsWith(catalogOut) || !existsSync(path)) return void res.writeHead(404).end();
  res.writeHead(200, { "content-type": extname(path) === ".json" ? "application/json" : "application/zip" }).end(readFileSync(path));
});
await new Promise<void>((r) => catalogServer.listen(0, "127.0.0.1", () => r()));
const catalogPort = (catalogServer.address() as { port: number }).port;

// A fake webhook receiver: notification tests send here, never to a real service.
// POST stores the request; GET /received returns everything stored so far.
const received: Array<{ path: string; headers: Record<string, unknown>; body: string }> = [];
const hookServer = createServer((req, res) => {
  if (req.method === "GET" && req.url === "/received") return void res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(received));
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    received.push({ path: req.url ?? "/", headers: req.headers, body });
    res.writeHead(204).end();
  });
});
await new Promise<void>((r) => hookServer.listen(0, "127.0.0.1", () => r()));
const hookPort = (hookServer.address() as { port: number }).port;

// A backup directory as the backup service leaves it: one backup set and its status file.
const backupDir = join(work, "backups");
mkdirSync(backupDir, { recursive: true });
writeFileSync(join(backupDir, "certforge-2026-12-19T0330Z.dump"), "PGDMP e2e fake dump");
writeFileSync(join(backupDir, "certforge-2026-12-19T0330Z-data.tgz"), "e2e fake data archive");
writeFileSync(
  join(backupDir, ".status.json"),
  JSON.stringify({ lastRunAt: new Date().toISOString(), ok: true, lastSuccessAt: new Date().toISOString(), latest: "certforge-2026-12-19T0330Z", error: null, keep: 14, time: "03:30" }),
);

const env = {
  ...process.env,
  NODE_ENV: "production",
  NEXT_TELEMETRY_DISABLED: "1",
  DATABASE_URL: `postgresql://e2e:e2e@127.0.0.1:${port}/certforge_e2e`,
  CERTFORGE_URL: "http://127.0.0.1:3100",
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
  CERTFORGE_DATA_DIR: join(work, "data"),
  CERTFORGE_PACKS_DIR: packsDir,
  CERTFORGE_CATALOG_URL: `http://127.0.0.1:${catalogPort}/index.json`,
  CERTFORGE_BACKUP_DIR: backupDir,
  E2E_BACKUP_DIR: backupDir,
  E2E_BASE_URL: "http://127.0.0.1:3100",
  E2E_HOOK_URL: `http://127.0.0.1:${hookPort}`,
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
  // Asynchronous, so this process keeps serving the test catalog while Playwright runs.
  code = await new Promise<number>((done) => {
    const pw = spawn(`pnpm exec playwright test ${args}`, { cwd: join(root, "apps/web"), env, stdio: "inherit", shell: true });
    pw.on("exit", (c) => done(c === 0 ? 0 : 1));
  });
} finally {
  if (server?.pid) {
    try {
      server.kill("SIGTERM");
    } catch {
      // already exited
    }
  }
  catalogServer.close();
  hookServer.close();
  await pg.stop().catch(() => {});
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(code);
