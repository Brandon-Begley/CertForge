/**
 * Build the pack catalog that CertForge's "Add a certification" page reads.
 *
 *   pnpm packs:catalog                     # certification-packs/  ->  catalog/
 *   pnpm packs:catalog <packsDir> <outDir>
 *
 * Every pack is validated first; one invalid pack fails the build. Archives are deterministic, so an
 * unchanged pack keeps the same file and SHA-256. Older archives are kept so existing links keep working.
 */
import { catalogEntry, loadPack, packArchive, readPackDirectory } from "@certforge/certification-engine";
import type { CatalogEntry, CatalogIndex } from "@certforge/schemas";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export function findPackDirs(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (existsSync(join(dir, "manifest.json"))) return void out.push(dir);
    if (depth === 0) return;
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith(".") || name.startsWith("_")) continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p, depth - 1);
    }
  };
  walk(root, 3);
  return out;
}

export function buildCatalog(packsDir: string, outDir: string, name = "CertForge pack catalog"): CatalogIndex {
  mkdirSync(join(outDir, "packs"), { recursive: true });
  const entries: CatalogEntry[] = [];
  for (const dir of findPackDirs(packsDir)) {
    const report = loadPack({ dir });
    if (!report.ok || !report.pack) {
      throw new Error(`${dir} is invalid:\n${report.errors.map((e) => `  ${e.file}${e.path ? ` [${e.path}]` : ""}: ${e.message}`).join("\n")}`);
    }
    const m = report.pack.manifest;
    const archive = packArchive(readPackDirectory(dir));
    const file = `${m.id}-${m.exam.code}-${m.version}.zip`.toLowerCase();
    const target = join(outDir, "packs", file);
    if (existsSync(target) && !Buffer.from(readFileSync(target)).equals(Buffer.from(archive))) {
      throw new Error(`${file} already exists with different contents. Bump the pack version in ${dir}/manifest.json.`);
    }
    writeFileSync(target, archive);
    entries.push(catalogEntry(report.pack, archive, `packs/${file}`));
  }
  entries.sort((a, b) => a.name.localeCompare(b.name) || a.examCode.localeCompare(b.examCode));
  const index: CatalogIndex = { formatVersion: 1, name, updatedAt: new Date().toISOString().slice(0, 10), packs: entries };
  writeFileSync(join(outDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`);
  return index;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/").replace(/^([A-Za-z]):/, "/$1:")}` || process.argv[1]?.endsWith("build-catalog.ts")) {
  const [packsDir = "certification-packs", outDir = "catalog"] = process.argv.slice(2);
  const index = buildCatalog(resolve(packsDir), resolve(outDir));
  for (const p of index.packs) console.log(`${p.name} ${p.examCode} v${p.version}  ${p.archive.url}  ${p.archive.bytes} bytes  sha256 ${p.archive.sha256.slice(0, 12)}…`);
  console.log(`wrote ${resolve(outDir, "index.json")}`);
}
