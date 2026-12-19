import { isLabType, LAB_TYPES } from "@certforge/drills";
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
  // Calculated drills hold no facts to review; fact and sequence drills do.
  const factDrills = pack.labs.filter((l) => !(isLabType(l.labType) && LAB_TYPES[l.labType].computed));
  const items = [...pack.lessons, ...pack.questions, ...pack.flashcards, ...pack.glossary, ...factDrills];
  const ai = items.some((i) => i.origin === "ai_generated" || i.origin === "ai_assisted");
  const unreviewed = items.filter((i) => i.reviewStatus !== "reviewed").length;
  const kinds = [pack.lessons.length && "lessons", pack.questions.length && "questions", pack.flashcards.length && "flashcards", pack.glossary.length && "glossary", factDrills.length && "drills"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1");
  return {
    id: m.id,
    examCode: m.exam.code,
    name: m.name,
    vendor: m.vendor.name,
    certification: m.certification.name,
    version: m.version,
    description: m.description ?? "",
    ...(items.length
      ? { contentNote: `${ai ? `${kinds[0]!.toUpperCase()}${kinds.slice(1)} drafted with AI; ` : ""}${unreviewed ? `${unreviewed} of ${items.length} items not yet reviewed by a person.` : `all ${items.length} items reviewed by a person.`}` }
      : { contentNote: "Exam outline and links only; no lessons or questions yet." }),
    counts: { objectives: pack.objectives.domains.reduce((n, d) => n + d.objectives.length, 0), lessons: pack.lessons.length, questions: pack.questions.length, flashcards: pack.flashcards.length, resources: pack.resources.length },
    archive: { url, sha256: createHash("sha256").update(archive).digest("hex"), bytes: archive.byteLength },
  };
}
