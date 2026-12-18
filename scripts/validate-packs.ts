/**
 * Validate every pack under certification-packs/ (and any extra directories given) and print a coverage summary.
 * Exits non-zero if any pack has errors. Used in CI.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { coverageReport, loadPack } from "@certforge/certification-engine";

function findPackDirs(root: string): string[] {
  if (!existsSync(root)) return [];
  if (existsSync(join(root, "manifest.json"))) return [root];
  return readdirSync(root)
    .map((n) => join(root, n))
    .filter((p) => statSync(p).isDirectory())
    .flatMap(findPackDirs);
}

const roots = process.argv.length > 2 ? process.argv.slice(2) : ["certification-packs"];
let failed = false;
for (const dir of roots.flatMap((r) => findPackDirs(resolve(r)))) {
  const report = loadPack({ dir });
  console.log(`\n${dir}`);
  for (const e of report.errors) console.log(`  ERROR   ${e.file}${e.path ? ` [${e.path}]` : ""}: ${e.message}`);
  const warnCounts = new Map<string, number>();
  for (const w of report.warnings) warnCounts.set(w.message, (warnCounts.get(w.message) ?? 0) + 1);
  for (const [msg, n] of warnCounts) console.log(`  warning ${msg}${n > 1 ? ` (x${n})` : ""}`);
  if (!report.ok || !report.pack) {
    failed = true;
    continue;
  }
  const c = coverageReport(report.pack);
  const m = report.pack.manifest;
  console.log(`  OK  ${m.name} ${m.exam.code} v${m.version}`);
  console.log(`  objectives ${c.totals.objectives} | lessons ${c.totals.lessons} | questions ${c.totals.questions} (${c.totals.reviewedQuestions} reviewed) | flashcards ${c.totals.flashcards} | resources ${c.totals.resources} | labs ${c.totals.labs} | glossary ${c.totals.glossaryTerms}`);
  console.log(`  objectives with no content: ${c.objectivesWithoutContent}/${c.totals.objectives}`);
}
process.exit(failed ? 1 : 0);
