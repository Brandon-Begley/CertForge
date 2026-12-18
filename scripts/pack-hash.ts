/**
 * Recompute manifest.files (SHA-256 of every pack file) for one or more pack directories.
 * Usage: pnpm packs:hash certification-packs/comptia-network-plus/N10-009
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { computeFileHashes, readPackDirectory } from "@certforge/certification-engine";

const dirs = process.argv.slice(2);
if (dirs.length === 0) {
  console.error("Usage: pnpm packs:hash <pack-dir> [...]");
  process.exit(1);
}
for (const d of dirs) {
  const dir = resolve(d);
  const manifestPath = join(dir, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  manifest.files = computeFileHashes(readPackDirectory(dir));
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`${d}: ${Object.keys(manifest.files).length} files hashed`);
}
