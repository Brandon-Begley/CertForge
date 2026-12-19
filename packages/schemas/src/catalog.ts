import { z } from "zod";
import { semver } from "./pack";

/**
 * A pack catalog: an index.json listing pack archives that an administrator can install with one click.
 * Built by `pnpm packs:catalog`. Archive URLs are relative to the index (or absolute on the same origin);
 * each archive's SHA-256 is checked before the pack itself is validated.
 */
export const catalogEntrySchema = z.object({
  id: z.string().min(1).max(80),
  examCode: z.string().min(1).max(40),
  name: z.string().min(1).max(200),
  vendor: z.string().min(1).max(120),
  /** Certification the exam belongs to, e.g. "CompTIA A+" for both A+ exams. Used to group exams. */
  certification: z.string().min(1).max(160).optional(),
  version: semver,
  description: z.string().max(1000).default(""),
  /** Honest one-line status of the content, e.g. "Lessons and questions drafted by AI, not yet reviewed". */
  contentNote: z.string().max(300).optional(),
  counts: z
    .object({ objectives: z.number().int().min(0), lessons: z.number().int().min(0), questions: z.number().int().min(0), flashcards: z.number().int().min(0).optional(), resources: z.number().int().min(0) })
    .optional(),
  archive: z.object({
    url: z.string().min(1).max(500),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    bytes: z.number().int().positive(),
  }),
});

export const catalogIndexSchema = z.object({
  formatVersion: z.literal(1),
  name: z.string().min(1).max(120),
  updatedAt: z.string().max(40),
  packs: z.array(catalogEntrySchema).max(500),
});

export type CatalogEntry = z.infer<typeof catalogEntrySchema>;
export type CatalogIndex = z.infer<typeof catalogIndexSchema>;
