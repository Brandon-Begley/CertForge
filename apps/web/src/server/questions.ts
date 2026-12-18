import "server-only";
import { correctAnswer, gradeResponse, publicQuestion, renderMarkdown, type PublicQuestion, type QuestionResponse } from "@certforge/certification-engine";
import { questionSchema, type PackQuestion } from "@certforge/schemas";
import { z } from "zod";
import { db } from "./db";

export interface ServedQuestion {
  questionId: string;
  objectiveKeys: string[];
  difficulty: number;
  origin: string;
  reviewStatus: string;
  view: PublicQuestion & { stemHtml: string; scenarioHtml?: string };
  /** Questions in the current set, and how many this learner has never answered. */
  poolSize: number;
}

export interface AnswerFeedback {
  correct: boolean;
  score: number;
  answer: QuestionResponse;
  explanationHtml: string;
  choiceExplanations: Record<string, string>;
}

const id = z.string().min(1).max(40);
export const responseSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("single_choice"), choiceId: id }),
  z.object({ type: z.literal("multiple_choice"), choiceIds: z.array(id).max(12) }),
  z.object({ type: z.literal("true_false"), value: z.boolean() }),
  z.object({ type: z.literal("matching"), pairs: z.array(z.object({ promptId: id, targetId: id })).max(12) }),
  z.object({ type: z.literal("ordering"), order: z.array(id).max(12) }),
  z.object({ type: z.literal("fill_blank"), text: z.string().max(200) }),
]);

/** A question as the learner sees it: shuffled choices, rendered Markdown, never the answer. */
export async function serveQuestion(questionId: string, poolSize: number): Promise<ServedQuestion> {
  const row = await db().packQuestion.findUniqueOrThrow({
    where: { id: questionId },
    select: { id: true, difficulty: true, origin: true, reviewStatus: true, data: true, objectives: { select: { objective: { select: { key: true } } } } },
  });
  const q = questionSchema.parse(row.data);
  const view = publicQuestion(q, Math.floor(Math.random() * 2 ** 31));
  return {
    questionId: row.id,
    objectiveKeys: row.objectives.map((o) => o.objective.key).sort(),
    difficulty: row.difficulty,
    origin: row.origin,
    reviewStatus: row.reviewStatus,
    view: { ...view, stemHtml: renderMarkdown(q.stem), ...(q.scenario ? { scenarioHtml: renderMarkdown(q.scenario) } : {}) },
    poolSize,
  };
}

/** Grade a response, store it as assessment evidence, start the question's objectives, return feedback. */
export async function gradeAndRecord(
  enrollmentId: string,
  row: { id: string; revision: number; data: unknown; objectives: Array<{ objectiveId: string }> },
  response: QuestionResponse,
): Promise<AnswerFeedback> {
  const q: PackQuestion = questionSchema.parse(row.data);
  const { score, correct } = gradeResponse(q, response);
  const now = new Date();
  await db().$transaction(async (tx) => {
    await tx.questionAttempt.create({ data: { enrollmentId, questionId: row.id, revision: row.revision, score, correct, response: response as never } });
    // Practising starts an objective; it never marks it complete (that is the learner's call).
    for (const { objectiveId } of row.objectives) {
      await tx.objectiveProgress.upsert({
        where: { enrollmentId_objectiveId: { enrollmentId, objectiveId } },
        create: { enrollmentId, objectiveId, status: "in_progress", startedAt: now, lastActivityAt: now },
        update: { lastActivityAt: now },
      });
      await tx.objectiveProgress.updateMany({ where: { enrollmentId, objectiveId, status: "not_started" }, data: { status: "in_progress", startedAt: now } });
    }
  });
  return { correct, score, ...reveal(q) };
}

/** The correct answer and explanations (after grading, or for a question left blank in a mock exam). */
export function reveal(q: PackQuestion): Omit<AnswerFeedback, "correct" | "score"> {
  const choiceExplanations: Record<string, string> = {};
  if (q.type === "single_choice" || q.type === "multiple_choice") for (const c of q.choices) if (c.explanation) choiceExplanations[c.id] = c.explanation;
  return { answer: correctAnswer(q), explanationHtml: renderMarkdown(q.explanation), choiceExplanations };
}
