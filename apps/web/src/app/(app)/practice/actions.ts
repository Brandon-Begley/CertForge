"use server";
import { correctAnswer, gradeResponse, publicQuestion, renderMarkdown, type PublicQuestion, type QuestionResponse } from "@certforge/certification-engine";
import { questionSchema, type PackQuestion } from "@certforge/schemas";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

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

const pick = z.object({
  objectiveKey: z.string().max(20).nullable(),
  exclude: z.array(z.string().max(40)).max(500),
});

/**
 * The next practice question for the learner's active certification (optionally one objective).
 * Order: never answered first, then last answered wrong, then longest ago. The answer is never sent.
 */
export async function nextQuestion(input: z.infer<typeof pick>): Promise<ServedQuestion | { done: true; poolSize: number } | { error: string }> {
  const user = await requireUser();
  const parsed = pick.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const { objectiveKey, exclude } = parsed.data;

  let objectiveId: string | undefined;
  if (objectiveKey) {
    objectiveId = study.domains.flatMap((d) => d.objectives).find((o) => o.key === objectiveKey)?.id;
    if (!objectiveId) return { error: "Unknown objective." };
  }
  const pool = await db().packQuestion.findMany({
    where: { packRowId: study.pack.id, retiredAt: null, ...(objectiveId ? { objectives: { some: { objectiveId } } } : {}) },
    select: {
      id: true,
      attempts: { where: { enrollmentId: study.enrollment.id }, orderBy: { answeredAt: "desc" }, take: 1, select: { correct: true, answeredAt: true } },
    },
  });
  const candidates = pool.filter((q) => !exclude.includes(q.id));
  if (candidates.length === 0) return { done: true, poolSize: pool.length };

  const rank = (q: (typeof pool)[number]) => {
    const last = q.attempts[0];
    if (!last) return 0;
    return last.correct ? 2 : 1;
  };
  const best = Math.min(...candidates.map(rank));
  let group = candidates.filter((q) => rank(q) === best);
  if (best === 2) {
    const oldest = Math.min(...group.map((q) => q.attempts[0]!.answeredAt.getTime()));
    group = group.filter((q) => q.attempts[0]!.answeredAt.getTime() === oldest);
  }
  const chosen = group[Math.floor(Math.random() * group.length)]!;

  const row = await db().packQuestion.findUniqueOrThrow({
    where: { id: chosen.id },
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
    poolSize: pool.length,
  };
}

const id = z.string().min(1).max(40);
const responseSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("single_choice"), choiceId: id }),
  z.object({ type: z.literal("multiple_choice"), choiceIds: z.array(id).max(12) }),
  z.object({ type: z.literal("true_false"), value: z.boolean() }),
  z.object({ type: z.literal("matching"), pairs: z.array(z.object({ promptId: id, targetId: id })).max(12) }),
  z.object({ type: z.literal("ordering"), order: z.array(id).max(12) }),
  z.object({ type: z.literal("fill_blank"), text: z.string().max(200) }),
]);

/** Grade an answer, record it as assessment evidence, and return the answer with explanations. */
export async function submitAnswer(input: { questionId: string; response: QuestionResponse }): Promise<AnswerFeedback | { error: string }> {
  const user = await requireUser();
  const parsed = z.object({ questionId: id, response: responseSchema }).safeParse(input);
  if (!parsed.success) return { error: "That answer could not be read." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };

  const row = await db().packQuestion.findFirst({
    where: { id: parsed.data.questionId, packRowId: study.pack.id, retiredAt: null },
    select: { id: true, revision: true, data: true, objectives: { select: { objectiveId: true } } },
  });
  if (!row) return { error: "That question is no longer available." };
  const q: PackQuestion = questionSchema.parse(row.data);
  const response = parsed.data.response as QuestionResponse;
  const { score, correct } = gradeResponse(q, response);

  const now = new Date();
  const d = db();
  await d.$transaction(async (tx) => {
    await tx.questionAttempt.create({ data: { enrollmentId: study.enrollment.id, questionId: row.id, revision: row.revision, score, correct, response: response as never } });
    // Practising starts an objective; it never marks it complete (that is the learner's call).
    for (const { objectiveId } of row.objectives) {
      await tx.objectiveProgress.upsert({
        where: { enrollmentId_objectiveId: { enrollmentId: study.enrollment.id, objectiveId } },
        create: { enrollmentId: study.enrollment.id, objectiveId, status: "in_progress", startedAt: now, lastActivityAt: now },
        update: { lastActivityAt: now },
      });
      await tx.objectiveProgress.updateMany({
        where: { enrollmentId: study.enrollment.id, objectiveId, status: "not_started" },
        data: { status: "in_progress", startedAt: now },
      });
    }
  });
  revalidatePath("/", "layout");

  const choiceExplanations: Record<string, string> = {};
  if (q.type === "single_choice" || q.type === "multiple_choice") for (const c of q.choices) if (c.explanation) choiceExplanations[c.id] = c.explanation;
  return { correct, score, answer: correctAnswer(q), explanationHtml: renderMarkdown(q.explanation), choiceExplanations };
}
