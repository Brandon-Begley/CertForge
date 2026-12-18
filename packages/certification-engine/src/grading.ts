/**
 * Practice-question grading and the learner-facing view of a question.
 *
 * Answers never leave the server before the learner submits: `publicQuestion` strips them (and every
 * explanation), and `gradeResponse` scores a submitted response against the stored pack item.
 */
import type { PackQuestion } from "@certforge/schemas";

export type QuestionResponse =
  | { type: "single_choice"; choiceId: string }
  | { type: "multiple_choice"; choiceIds: string[] }
  | { type: "true_false"; value: boolean }
  | { type: "matching"; pairs: Array<{ promptId: string; targetId: string }> }
  | { type: "ordering"; order: string[] }
  | { type: "fill_blank"; text: string };

export interface PublicQuestion {
  type: PackQuestion["type"];
  stem: string;
  scenario?: string;
  /** single/multiple choice */
  choices?: Array<{ id: string; text: string }>;
  /** multiple choice: how many answers to pick */
  pick?: number;
  /** matching */
  prompts?: Array<{ id: string; text: string }>;
  targets?: Array<{ id: string; text: string }>;
  /** ordering (shuffled) */
  items?: Array<{ id: string; text: string }>;
}

export interface GradeResult {
  /** 0..1 */
  score: number;
  correct: boolean;
}

/** Small deterministic PRNG so a question shuffles the same way for one attempt (and in tests). */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rand = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** What the learner sees before answering: no answers, no explanations. */
export function publicQuestion(q: PackQuestion, seed: number): PublicQuestion {
  const base: PublicQuestion = { type: q.type, stem: q.stem, ...(q.scenario ? { scenario: q.scenario } : {}) };
  switch (q.type) {
    case "single_choice":
    case "multiple_choice": {
      const choices = q.choices.map((c) => ({ id: c.id, text: c.text }));
      return {
        ...base,
        choices: q.shuffle ? shuffled(choices, seed) : choices,
        ...(q.type === "multiple_choice" ? { pick: q.answer.choiceIds.length } : {}),
      };
    }
    case "true_false":
      return base;
    case "matching":
      return { ...base, prompts: q.prompts.map((p) => ({ id: p.id, text: p.text })), targets: shuffled(q.targets.map((t) => ({ id: t.id, text: t.text })), seed) };
    case "ordering":
      return { ...base, items: shuffled(q.items.map((i) => ({ id: i.id, text: i.text })), seed) };
    case "fill_blank":
      return base;
  }
}

const normalize = (s: string, caseSensitive: boolean) => {
  const t = s.trim().replace(/\s+/g, " ");
  return caseSensitive ? t : t.toLowerCase();
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Score a response. A response of the wrong type, or with unknown ids, scores 0. */
export function gradeResponse(q: PackQuestion, r: QuestionResponse): GradeResult {
  if (r.type !== q.type) return { score: 0, correct: false };
  let score = 0;
  switch (q.type) {
    case "single_choice":
      score = (r as { choiceId: string }).choiceId === q.answer.choiceId ? 1 : 0;
      break;
    case "multiple_choice": {
      const picked = new Set((r as { choiceIds: string[] }).choiceIds);
      const right = new Set(q.answer.choiceIds);
      const exact = picked.size === right.size && [...picked].every((id) => right.has(id));
      if (exact) score = 1;
      else if (q.partialCredit) {
        const hits = [...picked].filter((id) => right.has(id)).length;
        const misses = picked.size - hits;
        score = clamp01((hits - misses) / right.size);
      }
      break;
    }
    case "true_false":
      score = (r as { value: boolean }).value === q.answer.value ? 1 : 0;
      break;
    case "matching": {
      const want = new Map(q.answer.pairs.map((p) => [p.promptId, p.targetId]));
      const got = new Map((r as { pairs: Array<{ promptId: string; targetId: string }> }).pairs.map((p) => [p.promptId, p.targetId]));
      const hits = [...want].filter(([p, t]) => got.get(p) === t).length;
      score = hits === want.size ? 1 : q.partialCredit ? hits / want.size : 0;
      break;
    }
    case "ordering": {
      const order = (r as { order: string[] }).order;
      const want = q.answer.order;
      const hits = want.filter((id, i) => order[i] === id).length;
      score = hits === want.length && order.length === want.length ? 1 : q.partialCredit ? hits / want.length : 0;
      break;
    }
    case "fill_blank": {
      const text = normalize((r as { text: string }).text, q.answer.caseSensitive);
      score = text !== "" && q.answer.accepted.some((a) => normalize(a, q.answer.caseSensitive) === text) ? 1 : 0;
      break;
    }
  }
  return { score, correct: score === 1 };
}

/** The correct answer in display form (shown after the learner answers). */
export function correctAnswer(q: PackQuestion): QuestionResponse {
  switch (q.type) {
    case "single_choice":
      return { type: q.type, choiceId: q.answer.choiceId };
    case "multiple_choice":
      return { type: q.type, choiceIds: q.answer.choiceIds };
    case "true_false":
      return { type: q.type, value: q.answer.value };
    case "matching":
      return { type: q.type, pairs: q.answer.pairs };
    case "ordering":
      return { type: q.type, order: q.answer.order };
    case "fill_blank":
      return { type: q.type, text: q.answer.accepted[0]! };
  }
}
