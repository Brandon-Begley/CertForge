/**
 * Export the pack file schemas (Zod is the source of truth) as JSON Schema for editors and external
 * tooling: docs/schemas/<file>.schema.json. CI fails if the committed copies are out of date.
 *
 *   pnpm packs:schemas          write the files
 *   pnpm packs:schemas --check  exit 1 if any file would change
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { manifestSchema, packFileSchemas } from "@certforge/schemas";
import { z } from "zod";

const outDir = resolve(import.meta.dirname, "../docs/schemas");
const check = process.argv.includes("--check");
mkdirSync(outDir, { recursive: true });
let stale = 0;
for (const [file, schema] of Object.entries({ "manifest.json": manifestSchema, ...packFileSchemas })) {
  const name = file.replace(/\.json$/, "");
  const json = z.toJSONSchema(schema as z.ZodType, { target: "draft-2020-12", io: "input", unrepresentable: "any" });
  const doc = { $id: `https://certforge.invalid/schemas/pack-v1/${name}.schema.json`, title: `CertForge pack v1 – ${file}`, ...json };
  const text = JSON.stringify(doc, null, 2) + "\n";
  const path = resolve(outDir, `${name}.schema.json`);
  if (check) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
      console.error(`stale: docs/schemas/${name}.schema.json`);
      stale++;
    }
  } else {
    writeFileSync(path, text);
    console.log(`wrote docs/schemas/${name}.schema.json`);
  }
}
if (check && stale) {
  console.error("Run `pnpm packs:schemas` and commit the result.");
  process.exit(1);
}
