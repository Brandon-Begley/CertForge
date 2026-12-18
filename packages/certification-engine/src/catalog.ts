import type { CatalogEntry } from "@certforge/schemas";
import { zipSync, type Zippable } from "fflate";
import { createHash } from "node:crypto";
import type { PackFiles } from "./files";
import type { ParsedPack } from "./validate";

/** Fixed timestamp so the same pack always produces the same archive bytes (and SHA-256). */
// Zip timestamps are stored as local wall-clock time, so build the date from local components: every
// machine then writes 2000-01-01 00:00 and archives are byte-identical whatever the timezone.
const FIXED_MTIME = new Date(2000, 0, 1, 0, 0, 0);

/** Zip a pack's files deterministically (sorted paths, fixed timestamps). */
export function packArchive(files: PackFiles): Uint8Array {
  const entries: Zippable = {};
  for (const path of [...files.keys()].sort()) entries[path] = [files.get(path)!, { mtime: FIXED_MTIME, level: 9 }];
  return zipSync(entries, { mtime: FIXED_MTIME });
}

/** The catalog entry describing a validated pack and its archive. */
export function catalogEntry(pack: ParsedPack, archive: Uint8Array, url: string): CatalogEntry {
  const m = pack.manifest;
  const items = [...pack.lessons, ...pack.questions];
  const ai = items.some((i) => "origin" in i && i.origin === "ai_generated");
  const unreviewed = items.filter((i) => i.reviewStatus !== "reviewed").length;
  return {
    id: m.id,
    examCode: m.exam.code,
    name: m.name,
    vendor: m.vendor.name,
    version: m.version,
    description: m.description ?? "",
    ...(items.length
      ? { contentNote: unreviewed ? `${ai ? "Lessons and questions drafted by AI; " : ""}${unreviewed} of ${items.length} items not yet reviewed by a person.` : "All lessons and questions reviewed." }
      : { contentNote: "Exam outline and links only; no lessons or questions yet." }),
    counts: { objectives: pack.objectives.domains.reduce((n, d) => n + d.objectives.length, 0), lessons: pack.lessons.length, questions: pack.questions.length, resources: pack.resources.length },
    archive: { url, sha256: createHash("sha256").update(archive).digest("hex"), bytes: archive.byteLength },
  };
}
