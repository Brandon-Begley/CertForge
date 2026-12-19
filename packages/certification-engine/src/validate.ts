/**
 * Full validation of a certification pack held in memory.
 * Produces a report with errors (pack rejected) and warnings (pack accepted, shown to admins).
 */
import { parseLabParams } from "@certforge/drills";
import { APP_VERSION, compareSemver, sha256Hex } from "@certforge/core";
import {
  manifestSchema,
  packFileSchemas,
  REQUIRED_PACK_FILES,
  type PackAssessment,
  type PackAttribution,
  type PackDataFile,
  type PackFlashcard,
  type PackGlossaryTerm,
  type PackLab,
  type PackLesson,
  type PackManifest,
  type PackQuestion,
  type PackResource,
  type ObjectivesFile,
} from "@certforge/schemas";
import type { z } from "zod";
import type { PackFiles } from "./files";
import { findUnsafeMarkdown } from "./sanitize";

export interface Issue {
  file: string;
  path?: string;
  message: string;
}

export interface ParsedPack {
  manifest: PackManifest;
  objectives: ObjectivesFile;
  attribution: PackAttribution;
  questions: PackQuestion[];
  flashcards: PackFlashcard[];
  resources: PackResource[];
  glossary: PackGlossaryTerm[];
  lessons: PackLesson[];
  assessments: PackAssessment[];
  labs: PackLab[];
  /** Lesson Markdown by lesson file path. */
  lessonBodies: Map<string, string>;
  /** SHA-256 over the sorted list of (path, hash) — identifies exact pack contents. */
  checksum: string;
}

export interface ValidationReport {
  ok: boolean;
  errors: Issue[];
  warnings: Issue[];
  pack?: ParsedPack;
}

const decoder = new TextDecoder("utf-8", { fatal: true });

function formatZodIssues(file: string, error: z.ZodError): Issue[] {
  return error.issues.slice(0, 50).map((i) => ({ file, path: i.path.join("."), message: i.message }));
}

function parseJson(files: PackFiles, file: string, errors: Issue[]): unknown {
  const bytes = files.get(file);
  if (!bytes) return undefined;
  try {
    return JSON.parse(decoder.decode(bytes));
  } catch (e) {
    errors.push({ file, message: `Invalid JSON or UTF-8: ${(e as Error).message}` });
    return undefined;
  }
}

export interface ValidateOptions {
  appVersion?: string;
}

export function validatePack(files: PackFiles, options: ValidateOptions = {}): ValidationReport {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const appVersion = options.appVersion ?? APP_VERSION;

  for (const required of REQUIRED_PACK_FILES) {
    if (!files.has(required)) errors.push({ file: required, message: "Required file is missing" });
  }
  if (errors.length) return { ok: false, errors, warnings };

  // 1. Manifest
  const manifestResult = manifestSchema.safeParse(parseJson(files, "manifest.json", errors));
  if (!manifestResult.success) {
    errors.push(...formatZodIssues("manifest.json", manifestResult.error));
    return { ok: false, errors, warnings };
  }
  const manifest = manifestResult.data;

  if (compareSemver(manifest.minAppVersion, appVersion) > 0) {
    errors.push({ file: "manifest.json", path: "minAppVersion", message: `Pack requires CertForge ${manifest.minAppVersion} or newer (this is ${appVersion})` });
  }
  if (manifest.exam.verification.status !== "verified") {
    warnings.push({ file: "manifest.json", path: "exam.verification", message: "Exam facts are not marked verified against the vendor" });
  }

  // 2. Integrity: every file except the manifest must be listed with a matching hash, and nothing extra.
  const hashes: Array<[string, string]> = [];
  for (const [path, bytes] of files) {
    if (path === "manifest.json") continue;
    const declared = manifest.files[path];
    const actual = sha256Hex(bytes);
    hashes.push([path, actual]);
    if (!declared) errors.push({ file: path, message: "File is not listed in manifest.files (integrity)" });
    else if (declared.sha256 !== actual) errors.push({ file: path, message: "SHA-256 does not match manifest.files (file changed or corrupted)" });
  }
  for (const path of Object.keys(manifest.files)) {
    if (!files.has(path)) errors.push({ file: path, message: "Listed in manifest.files but missing from the pack" });
  }

  // 3. Unknown top-level files
  const knownTop = new Set<string>([...REQUIRED_PACK_FILES, ...Object.keys(packFileSchemas), "README.md", "NOTICE", "CHANGELOG.md"]);
  for (const path of files.keys()) {
    if (path.includes("/")) {
      const top = path.split("/")[0];
      if (!["lessons", "labs", "assets"].includes(top!)) errors.push({ file: path, message: "Files must be at the pack root or in lessons/, labs/ or assets/" });
    } else if (!knownTop.has(path)) {
      errors.push({ file: path, message: "Unknown file at the pack root" });
    }
  }

  // 4. Data files
  const parsed: Partial<Record<PackDataFile, unknown>> = {};
  for (const [file, schema] of Object.entries(packFileSchemas) as Array<[PackDataFile, z.ZodType]>) {
    if (!files.has(file)) continue;
    const result = schema.safeParse(parseJson(files, file, errors));
    if (!result.success) errors.push(...formatZodIssues(file, result.error));
    else parsed[file] = result.data;
  }
  if (errors.length) return { ok: false, errors, warnings };

  const objectives = parsed["objectives.json"] as ObjectivesFile;
  const attribution = parsed["attribution.json"] as PackAttribution;
  const items = <T>(file: PackDataFile) => ((parsed[file] as { items: T[] } | undefined)?.items ?? []);
  const questions = items<PackQuestion>("questions.json");
  const flashcards = items<PackFlashcard>("flashcards.json");
  const resources = items<PackResource>("resources.json");
  const glossary = items<PackGlossaryTerm>("glossary.json");
  const lessons = items<PackLesson>("lessons.json");
  const assessments = items<PackAssessment>("assessments.json");
  const labs = items<PackLab>("labs.json");

  // 5. Referential integrity
  const objectiveIds = new Set<string>();
  const seen = (set: Set<string>, id: string, file: string, kind: string) => {
    if (set.has(id)) errors.push({ file, message: `Duplicate ${kind} id "${id}"` });
    set.add(id);
  };
  const domainIds = new Set<string>();
  for (const d of objectives.domains) {
    seen(domainIds, d.id, "objectives.json", "domain");
    for (const o of d.objectives) {
      seen(objectiveIds, o.id, "objectives.json", "objective");
      for (const c of o.children) seen(objectiveIds, c.id, "objectives.json", "objective");
      if (o.verification.status !== "verified") {
        warnings.push({ file: "objectives.json", path: o.id, message: "Objective title not verified against the vendor" });
      }
    }
  }
  const checkObjectiveRefs = (file: string, id: string, refs: string[]) => {
    for (const ref of refs) if (!objectiveIds.has(ref)) errors.push({ file, path: id, message: `Unknown objective "${ref}"` });
  };
  for (const p of objectives.learningPaths) checkObjectiveRefs("objectives.json", p.id, p.objectiveIds);

  const questionIds = new Set<string>();
  for (const q of questions) {
    seen(questionIds, q.id, "questions.json", "question");
    checkObjectiveRefs("questions.json", q.id, q.objectiveIds);
    if (q.media && !files.has(q.media.path)) errors.push({ file: "questions.json", path: q.id, message: `Missing media file ${q.media.path}` });
    checkQuestionAnswer(q, errors);
    for (const [field, text] of [["stem", q.stem], ["explanation", q.explanation], ["scenario", q.scenario ?? ""]] as const) {
      const unsafe = findUnsafeMarkdown(text);
      if (unsafe) errors.push({ file: "questions.json", path: `${q.id}.${field}`, message: `Disallowed content: ${unsafe}` });
    }
  }
  const flashcardIds = new Set<string>();
  for (const f of flashcards) {
    seen(flashcardIds, f.id, "flashcards.json", "flashcard");
    checkObjectiveRefs("flashcards.json", f.id, f.objectiveIds);
    if (f.frontImage && !files.has(f.frontImage.path)) errors.push({ file: "flashcards.json", path: f.id, message: `Missing image ${f.frontImage.path}` });
  }
  const resourceIds = new Set<string>();
  const resourceUrls = new Map<string, string>();
  for (const r of resources) {
    seen(resourceIds, r.id, "resources.json", "resource");
    checkObjectiveRefs("resources.json", r.id, r.objectiveIds);
    const prior = resourceUrls.get(r.url);
    if (prior) warnings.push({ file: "resources.json", path: r.id, message: `Same URL as resource "${prior}"` });
    resourceUrls.set(r.url, r.id);
  }
  const glossaryIds = new Set<string>();
  for (const g of glossary) {
    seen(glossaryIds, g.id, "glossary.json", "glossary term");
    checkObjectiveRefs("glossary.json", g.id, g.objectiveIds);
  }
  const lessonIds = new Set<string>();
  const lessonBodies = new Map<string, string>();
  for (const l of lessons) {
    seen(lessonIds, l.id, "lessons.json", "lesson");
    checkObjectiveRefs("lessons.json", l.id, l.objectiveIds);
    const bytes = files.get(l.file);
    if (!bytes) {
      errors.push({ file: "lessons.json", path: l.id, message: `Missing lesson file ${l.file}` });
      continue;
    }
    let body: string;
    try {
      body = decoder.decode(bytes);
    } catch {
      errors.push({ file: l.file, message: "Lesson is not valid UTF-8" });
      continue;
    }
    const unsafe = findUnsafeMarkdown(body);
    if (unsafe) errors.push({ file: l.file, message: `Disallowed content: ${unsafe}` });
    lessonBodies.set(l.file, body);
  }
  const assessmentIds = new Set<string>();
  for (const a of assessments) {
    seen(assessmentIds, a.id, "assessments.json", "assessment");
    if (a.selection.strategy === "fixed") {
      for (const qid of a.selection.questionIds) {
        if (!questionIds.has(qid)) errors.push({ file: "assessments.json", path: a.id, message: `Unknown question "${qid}"` });
      }
      if (a.selection.questionIds.length !== a.questionCount) {
        errors.push({ file: "assessments.json", path: a.id, message: "questionCount must equal the number of fixed questionIds" });
      }
    } else if (questions.length < a.questionCount) {
      warnings.push({ file: "assessments.json", path: a.id, message: `Needs ${a.questionCount} questions but the pack has ${questions.length}` });
    }
  }
  const labIds = new Set<string>();
  for (const lab of labs) {
    seen(labIds, lab.id, "labs.json", "lab");
    checkObjectiveRefs("labs.json", lab.id, lab.objectiveIds);
    const params = parseLabParams(lab.labType, lab.params);
    if (!params.ok) errors.push({ file: "labs.json", path: lab.id, message: params.error });
  }

  if (errors.length) return { ok: false, errors, warnings };

  const checksum = sha256Hex(
    hashes
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([p, h]) => `${p}\0${h}`)
      .join("\n"),
  );

  return {
    ok: true,
    errors,
    warnings,
    pack: { manifest, objectives, attribution, questions, flashcards, resources, glossary, lessons, assessments, labs, lessonBodies, checksum },
  };
}

function checkQuestionAnswer(q: PackQuestion, errors: Issue[]) {
  const fail = (message: string) => errors.push({ file: "questions.json", path: q.id, message });
  const uniq = (ids: string[]) => new Set(ids).size === ids.length;
  switch (q.type) {
    case "single_choice": {
      const ids = q.choices.map((c) => c.id);
      if (!uniq(ids)) fail("Duplicate choice ids");
      if (!ids.includes(q.answer.choiceId)) fail("Answer refers to an unknown choice");
      break;
    }
    case "multiple_choice": {
      const ids = q.choices.map((c) => c.id);
      if (!uniq(ids)) fail("Duplicate choice ids");
      if (!uniq(q.answer.choiceIds)) fail("Duplicate answer ids");
      if (q.answer.choiceIds.some((id) => !ids.includes(id))) fail("Answer refers to an unknown choice");
      if (q.answer.choiceIds.length >= ids.length) fail("At least one choice must be incorrect");
      break;
    }
    case "matching": {
      const prompts = new Set(q.prompts.map((p) => p.id));
      const targets = new Set(q.targets.map((t) => t.id));
      if (prompts.size !== q.prompts.length || targets.size !== q.targets.length) fail("Duplicate prompt or target ids");
      const paired = new Set(q.answer.pairs.map((p) => p.promptId));
      if (paired.size !== q.answer.pairs.length) fail("A prompt is paired twice");
      for (const p of q.answer.pairs) {
        if (!prompts.has(p.promptId) || !targets.has(p.targetId)) fail(`Pair ${p.promptId}→${p.targetId} refers to unknown ids`);
      }
      if (paired.size !== prompts.size) fail("Every prompt needs exactly one answer pair");
      break;
    }
    case "ordering": {
      const ids = q.items.map((i) => i.id);
      if (!uniq(ids)) fail("Duplicate item ids");
      if (q.answer.order.length !== ids.length || !q.answer.order.every((id) => ids.includes(id)) || !uniq(q.answer.order)) {
        fail("Answer order must list every item exactly once");
      }
      break;
    }
    case "true_false":
    case "fill_blank":
      break;
  }
}
