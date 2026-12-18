/**
 * Local development PostgreSQL without Docker (ADR-0011).
 * Starts PostgreSQL 18 from the embedded-postgres package with data in .dev-data/postgres,
 * listening on 127.0.0.1 only. Stop with Ctrl+C.
 *
 *   pnpm dev:db      then, in another terminal:   pnpm db:deploy && pnpm dev
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const port = Number(process.env.DEV_DB_PORT ?? 54329);
const dataDir = resolve(".dev-data/postgres");
const fresh = !existsSync(dataDir);

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "certforge",
  password: "certforge-dev-only",
  port,
  persistent: true,
  // UTF-8 regardless of the OS code page (Windows would otherwise pick WIN1252 and reject lesson text).
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
  onLog: () => {},
});

if (fresh) await pg.initialise();
await pg.start();
// Create the database if it does not exist yet (never drops anything).
const client = pg.getPgClient();
await client.connect();
const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", ["certforge_dev"]);
if (exists.rowCount === 0) await client.query("CREATE DATABASE certforge_dev ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0");
const enc = await client.query("SELECT pg_encoding_to_char(encoding) AS enc FROM pg_database WHERE datname = 'certforge_dev'");
if (enc.rows[0]?.enc !== "UTF8") {
  console.warn(
    `certforge_dev uses ${enc.rows[0]?.enc}, not UTF8, so pack content with non-Latin characters will fail to install.\n` +
      "It was created by an older version of this script. Stop this, delete .dev-data/postgres (this erases your local dev data), and run pnpm dev:db again.",
  );
}
await client.end();
console.log(`Development PostgreSQL running on 127.0.0.1:${port}`);
console.log(`DATABASE_URL=postgresql://certforge:certforge-dev-only@127.0.0.1:${port}/certforge_dev`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
