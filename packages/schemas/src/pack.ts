/**
 * Certification pack format, version 1.
 *
 * These Zod schemas are the single source of truth for the pack format (ADR-0005).
 * JSON Schema files in docs/schemas are generated from them with `pnpm packs:schemas`.
 * The human-readable specification is docs/certification-pack-spec.md.
 */
import { z } from "zod";

export const PACK_FORMAT_VERSION = 1 as const;

/** Stable content identifier: letters, digits, dot, dash, underscore. Never reuse an ID for different content. */
export const stableId = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "IDs may contain letters, digits, '.', '-' and '_' and must start with a letter or digit");

export const packSlug = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Pack IDs are lowercase words separated by single dashes");

export const semver = z
  .string()
  .regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "Use semantic versioning, e.g. 1.2.0");

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

/** Only http(s) URLs are allowed anywhere in a pack. */
export const httpUrl = z
  .string()
  .max(2048)
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "Only http and https URLs are allowed");

/** Relative path inside the pack. Traversal and absolute paths are rejected again by the engine. */
export const packPath = z
  .string()
  .min(1)
  .max(200)
  .regex(/^(?!\/)(?!.*\.\.)(?!.*\\)[A-Za-z0-9._\/-]+$/, "Paths must be relative, use '/', and must not contain '..'");

const person = z.object({
  name: z.string().min(1).max(120),
  url: httpUrl.optional(),
});

const verification = z.object({
  status: z.enum(["verified", "unverified"]),
  /** Where the fact was checked (official vendor page, document and version). */
  source: z.string().max(300).optional(),
  checkedAt: isoDate.optional(),
});

export const manifestSchema = z
  .object({
    $schema: z.string().optional(),
    formatVersion: z.literal(PACK_FORMAT_VERSION),
    id: packSlug,
    name: z.string().min(1).max(120),
    description: z.string().max(2000).optional(),
    vendor: z.object({ name: z.string().min(1).max(120), url: httpUrl.optional() }),
    certification: z.object({
      name: z.string().min(1).max(160),
      level: z.string().max(60).optional(),
    }),
    exam: z.object({
      /** Exam code / revision identifier. A different code is a different certification row; progress never merges across codes. */
      code: z.string().min(1).max(40).regex(/^[A-Za-z0-9._-]+$/),
      revision: z.string().max(40).optional(),
      status: z.enum(["current", "retiring", "retired", "beta", "upcoming"]),
      launchDate: isoDate.optional(),
      retirementDate: isoDate.optional(),
      /** Free text when the vendor only gives an estimate, e.g. "estimated 2027". */
      retirementNote: z.string().max(200).optional(),
      durationMinutes: z.number().int().positive().max(1440).optional(),
      maxQuestions: z.number().int().positive().max(1000).optional(),
      questionFormats: z.array(z.string().min(1).max(60)).max(20).default([]),
      passingScore: z
        .object({
          score: z.number(),
          scaleMin: z.number(),
          scaleMax: z.number(),
        })
        .optional(),
      officialUrl: httpUrl.optional(),
      verification,
    }),
    version: semver,
    publishedAt: isoDate,
    updatedAt: isoDate,
    minAppVersion: semver,
    license: z.object({
      /** SPDX identifier for original content in this pack, e.g. CC-BY-SA-4.0. */
      content: z.string().min(1).max(60),
      file: packPath.default("LICENSE"),
    }),
    authors: z.array(person).min(1).max(50),
    maintainers: z.array(person).max(50).default([]),
    /** Shown on the certification page, e.g. a non-affiliation statement. */
    disclaimer: z.string().min(1).max(1000),
    dependencies: z
      .array(z.object({ packId: packSlug, versionRange: z.string().max(40) }))
      .max(10)
      .default([]),
    /** SHA-256 (hex) of every file in the pack except manifest.json. */
    files: z.record(packPath, z.object({ sha256: z.string().regex(/^[a-f0-9]{64}$/) })),
  })
  .strict();

export const objectiveSchema = z.object({
  id: stableId,
  title: z.string().min(1).max(300),
  summary: z.string().max(2000).optional(),
  children: z
    .array(z.object({ id: stableId, title: z.string().min(1).max(300) }))
    .max(100)
    .default([]),
  verification,
});

export const domainSchema = z.object({
  id: stableId,
  title: z.string().min(1).max(200),
  /** Percentage of the exam (0–100). Weights across domains must sum to 100. */
  weight: z.number().min(0).max(100),
  objectives: z.array(objectiveSchema).min(1).max(200),
});

export const learningPathSchema = z.object({
  id: stableId,
  title: z.string().min(1).max(160),
  description: z.string().max(1000).optional(),
  audience: z.enum(["beginner", "experienced", "any"]).default("any"),
  objectiveIds: z.array(stableId).min(1),
});

export const objectivesFileSchema = z
  .object({
    $schema: z.string().optional(),
    domains: z.array(domainSchema).min(1).max(50),
    learningPaths: z.array(learningPathSchema).max(20).default([]),
  })
  .superRefine((data, ctx) => {
    const total = data.domains.reduce((sum, d) => sum + d.weight, 0);
    if (Math.abs(total - 100) > 0.5) {
      ctx.addIssue({ code: "custom", message: `Domain weights must sum to 100 (got ${total})`, path: ["domains"] });
    }
  });

const reviewStatus = z.enum(["draft", "in_review", "reviewed", "retired"]);
/**
 * Provenance. `original`: written by a person. `ai_assisted`: drafted with AI help, then edited by a person.
 * `ai_generated`: drafted by AI and not yet edited by a person (shown with a notice). `licensed`: used under
 * a licence. Never claims review on its own; that is `reviewStatus`.
 */
const origin = z.enum(["original", "ai_assisted", "ai_generated", "licensed"]);
const reference = z.object({ title: z.string().min(1).max(300), url: httpUrl.optional() });
const markdown = z.string().min(1).max(20000);

const choice = z.object({
  id: stableId,
  text: z.string().min(1).max(2000),
  /** Why this choice is right or wrong. */
  explanation: z.string().max(4000).optional(),
});

const questionBase = z.object({
  id: stableId,
  revision: z.number().int().positive(),
  objectiveIds: z.array(stableId).min(1).max(10),
  difficulty: z.number().int().min(1).max(5),
  stem: markdown,
  /** Optional scenario text shown above the stem (scenario-based questions). */
  scenario: z.string().max(20000).optional(),
  /** Optional image/diagram (pack asset path) for diagram-based questions. */
  media: z.object({ path: packPath, alt: z.string().min(1).max(500) }).optional(),
  explanation: markdown,
  references: z.array(reference).max(10).default([]),
  reviewStatus,
  origin: origin.default("original"),
  tags: z.array(z.string().max(40)).max(20).default([]),
});

export const questionSchema = z.discriminatedUnion("type", [
  questionBase.extend({
    type: z.literal("single_choice"),
    choices: z.array(choice).min(2).max(10),
    answer: z.object({ choiceId: stableId }),
    shuffle: z.boolean().default(true),
  }),
  questionBase.extend({
    type: z.literal("multiple_choice"),
    choices: z.array(choice).min(3).max(12),
    answer: z.object({ choiceIds: z.array(stableId).min(2) }),
    shuffle: z.boolean().default(true),
    partialCredit: z.boolean().default(false),
  }),
  questionBase.extend({
    type: z.literal("true_false"),
    answer: z.object({ value: z.boolean() }),
  }),
  questionBase.extend({
    type: z.literal("matching"),
    prompts: z.array(z.object({ id: stableId, text: z.string().min(1).max(500) })).min(2).max(12),
    targets: z.array(z.object({ id: stableId, text: z.string().min(1).max(500) })).min(2).max(12),
    answer: z.object({ pairs: z.array(z.object({ promptId: stableId, targetId: stableId })).min(2) }),
    partialCredit: z.boolean().default(true),
  }),
  questionBase.extend({
    type: z.literal("ordering"),
    items: z.array(z.object({ id: stableId, text: z.string().min(1).max(500) })).min(2).max(12),
    answer: z.object({ order: z.array(stableId).min(2) }),
    partialCredit: z.boolean().default(false),
  }),
  questionBase.extend({
    type: z.literal("fill_blank"),
    answer: z.object({
      accepted: z.array(z.string().min(1).max(200)).min(1).max(20),
      caseSensitive: z.boolean().default(false),
    }),
  }),
]);

export const flashcardSchema = z.object({
  id: stableId,
  revision: z.number().int().positive(),
  objectiveIds: z.array(stableId).min(1).max(10),
  front: z.string().min(1).max(2000),
  back: z.string().min(1).max(4000),
  frontImage: z.object({ path: packPath, alt: z.string().min(1).max(500) }).optional(),
  reviewStatus,
  origin: origin.default("original"),
  tags: z.array(z.string().max(40)).max(20).default([]),
});

export const resourceSchema = z.object({
  id: stableId,
  title: z.string().min(1).max(300),
  provider: z.string().min(1).max(120),
  url: httpUrl,
  format: z.enum(["video", "playlist", "article", "documentation", "pdf", "interactive", "practice_test", "course", "book", "rfc", "other"]),
  cost: z.enum(["free", "paid", "freemium"]),
  objectiveIds: z.array(stableId).max(50).default([]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  estimatedMinutes: z.number().int().positive().max(100000).optional(),
  /** Date someone last opened the URL and confirmed it matches the title and description. Required. */
  verifiedAt: isoDate,
  /**
   * Embedding only where the provider permits it (YouTube embeds). The app plays it from
   * youtube-nocookie.com and measures watch time instead of relying on a self-reported tick.
   */
  embed: z.object({ kind: z.enum(["youtube"]), id: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "YouTube video id (11 characters)") }).optional(),
  notes: z.string().max(1000).optional(),
});

export const glossaryTermSchema = z.object({
  id: stableId,
  term: z.string().min(1).max(120),
  aliases: z.array(z.string().min(1).max(120)).max(10).default([]),
  definition: z.string().min(1).max(4000),
  objectiveIds: z.array(stableId).max(20).default([]),
  reviewStatus: reviewStatus.default("draft"),
  origin: origin.default("original"),
});

export const lessonSchema = z.object({
  id: stableId,
  revision: z.number().int().positive(),
  title: z.string().min(1).max(200),
  objectiveIds: z.array(stableId).min(1).max(10),
  /** Markdown file inside lessons/. */
  file: packPath.refine((p) => p.startsWith("lessons/") && p.endsWith(".md"), "Lesson files live in lessons/ and end in .md"),
  estimatedMinutes: z.number().int().positive().max(600),
  reviewStatus,
  origin: origin.default("original"),
});

export const assessmentSchema = z.object({
  id: stableId,
  title: z.string().min(1).max(200),
  kind: z.enum(["diagnostic", "mock", "quiz"]),
  description: z.string().max(2000).optional(),
  durationMinutes: z.number().int().positive().max(600),
  questionCount: z.number().int().positive().max(500),
  selection: z.discriminatedUnion("strategy", [
    z.object({ strategy: z.literal("fixed"), questionIds: z.array(stableId).min(1) }),
    /** Draw questions proportionally to domain weights; prefer questions the learner has not seen. */
    z.object({ strategy: z.literal("domain_weighted"), preferUnseen: z.boolean().default(true) }),
  ]),
});

export const labSchema = z.object({
  id: stableId,
  title: z.string().min(1).max(200),
  /** Name of a built-in lab type (e.g. "subnetting"). Packs never ship code. */
  labType: z.string().regex(/^[a-z][a-z0-9-]{1,40}$/),
  objectiveIds: z.array(stableId).min(1).max(10),
  difficulty: z.number().int().min(1).max(5),
  instructions: z.string().max(10000).optional(),
  /** Parameters validated by the lab type's own schema at install time. */
  params: z.record(z.string(), z.unknown()).default({}),
  reviewStatus,
  origin: origin.default("original"),
});

export const attributionSchema = z.object({
  $schema: z.string().optional(),
  entries: z
    .array(
      z.object({
        subject: z.string().min(1).max(300),
        source: z.string().min(1).max(300),
        url: httpUrl.optional(),
        license: z.string().min(1).max(200),
        notes: z.string().max(2000).optional(),
      }),
    )
    .min(1),
});

const listFile = <T extends z.ZodType>(item: T) =>
  z.object({ $schema: z.string().optional(), items: z.array(item).max(20000) });

export const packFileSchemas = {
  "objectives.json": objectivesFileSchema,
  "questions.json": listFile(questionSchema),
  "flashcards.json": listFile(flashcardSchema),
  "resources.json": listFile(resourceSchema),
  "glossary.json": listFile(glossaryTermSchema),
  "lessons.json": listFile(lessonSchema),
  "assessments.json": listFile(assessmentSchema),
  "labs.json": listFile(labSchema),
  "attribution.json": attributionSchema,
} as const;

export type PackDataFile = keyof typeof packFileSchemas;
export const REQUIRED_PACK_FILES = ["manifest.json", "objectives.json", "attribution.json", "LICENSE"] as const;

export type PackManifest = z.infer<typeof manifestSchema>;
export type ObjectivesFile = z.infer<typeof objectivesFileSchema>;
export type PackDomain = z.infer<typeof domainSchema>;
export type PackObjective = z.infer<typeof objectiveSchema>;
export type PackQuestion = z.infer<typeof questionSchema>;
export type PackFlashcard = z.infer<typeof flashcardSchema>;
export type PackResource = z.infer<typeof resourceSchema>;
export type PackGlossaryTerm = z.infer<typeof glossaryTermSchema>;
export type PackLesson = z.infer<typeof lessonSchema>;
export type PackAssessment = z.infer<typeof assessmentSchema>;
export type PackLab = z.infer<typeof labSchema>;
export type PackAttribution = z.infer<typeof attributionSchema>;
