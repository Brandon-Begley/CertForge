"use server";
import type { QuestionResponse } from "@certforge/certification-engine";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { gradeAndRecord, responseSchema, serveQuestion, type AnswerFeedback, type ServedQuestion } from "@/server/questions";
import { requireUser } from "@/server/session";

export type { AnswerFeedback, ServedQuestion } from "@/server/questions";

const pick = z.object({
  objectiveKey: z.string().max(20).nullable(),
  exclude: z.array(z.string().max(40)).max(500),
});

/**
 * The next practice question for the learner's active certification (optionally one objective or domain).
 * Order: never answered first, then last answered wrong, then longest ago. The answer is never sent.
 */
export async function nextQuestion(input: z.infer<typeof pick>): Promise<ServedQuestion | { done: true; poolSize: number } | { error: string }> {
  const user = await requireUser();
  const parsed = pick.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const { objectiveKey, exclude } = parsed.data;

  // Scope: one objective ("1.1"), a whole domain ("d:1.0"), or everything (null).
  let objectiveIds: string[] | undefined;
  if (objectiveKey?.startsWith("d:")) {
    objectiveIds = study.domains.find((d) => d.key === objectiveKey.slice(2))?.objectives.map((o) => o.id);
    if (!objectiveIds) return { error: "Unknown domain." };
  } else if (objectiveKey) {
    const id = study.domains.flatMap((d) => d.objectives).find((o) => o.key === objectiveKey)?.id;
    if (!id) return { error: "Unknown objective." };
    objectiveIds = [id];
  }
  const pool = await db().packQuestion.findMany({
    where: { packRowId: study.pack.id, retiredAt: null, ...(objectiveIds ? { objectives: { some: { objectiveId: { in: objectiveIds } } } } : {}) },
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

  return serveQuestion(chosen.id, pool.length);
}

const id = z.string().min(1).max(40);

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
  const feedback = await gradeAndRecord(study.enrollment.id, row, parsed.data.response as QuestionResponse);
  revalidatePath("/", "layout");
  return feedback;
}
