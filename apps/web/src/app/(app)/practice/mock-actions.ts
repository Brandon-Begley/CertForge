"use server";
import { selectMockQuestions, type QuestionResponse } from "@certforge/certification-engine";
import { questionSchema } from "@certforge/schemas";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { getActiveStudy, type ActiveStudy } from "@/server/learner";
import { mockSizes } from "@/server/mock";
import { gradeAndRecord, responseSchema, reveal, serveQuestion, type AnswerFeedback, type ServedQuestion } from "@/server/questions";
import { requireUser } from "@/server/session";

/** Answers are accepted this long after the clock runs out (slow networks, the automatic submit). */
const GRACE_MS = 2 * 60_000;

export interface MockStart {
  examId: string;
  /** Epoch milliseconds when time runs out. */
  deadline: number;
  timeLimitSec: number;
  unseenCount: number;
  questions: ServedQuestion[];
}

export interface MockResult {
  feedback: Array<AnswerFeedback | null>;
  /** Questions left blank, with the answer revealed for review. */
  revealed: Array<Omit<AnswerFeedback, "correct" | "score"> | null>;
  score: number;
  late: boolean;
  counted: boolean;
  unseenCount: number;
  questionCount: number;
}

async function payload(exam: { id: string; questionIds: string[]; deadlineAt: Date; timeLimitSec: number; unseenCount: number }): Promise<MockStart> {
  const questions: ServedQuestion[] = [];
  for (const id of exam.questionIds) questions.push(await serveQuestion(id, exam.questionIds.length));
  return { examId: exam.id, deadline: exam.deadlineAt.getTime(), timeLimitSec: exam.timeLimitSec, unseenCount: exam.unseenCount, questions };
}

async function openExam(study: ActiveStudy) {
  return db().mockExam.findFirst({
    where: { enrollmentId: study.enrollment.id, submittedAt: null, deadlineAt: { gt: new Date() } },
    orderBy: { startedAt: "desc" },
  });
}

export async function startMockExam(input: { size: "short" | "full" }): Promise<MockStart | { error: string }> {
  const user = await requireUser();
  const size = z.enum(["short", "full"]).safeParse(input?.size);
  if (!size.success) return { error: "Choose a length." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };

  const pool = await db().packQuestion.findMany({
    where: { packRowId: study.pack.id, retiredAt: null },
    select: {
      id: true,
      objectives: { select: { objective: { select: { domain: { select: { key: true } } } } }, take: 1 },
      attempts: { where: { enrollmentId: study.enrollment.id }, orderBy: { answeredAt: "desc" }, take: 1, select: { answeredAt: true } },
    },
  });
  const option = mockSizes(study, pool.length).find((o) => o.key === size.data);
  if (!option || option.questions === 0) return { error: "There aren't enough questions for a mock exam yet." };

  const selection = selectMockQuestions(
    pool.map((q) => ({ id: q.id, domainKey: q.objectives[0]?.objective.domain.key ?? "", lastAnsweredAt: q.attempts[0]?.answeredAt ?? null })),
    study.domains.map((d) => ({ key: d.key, weight: d.weight })),
    option.questions,
  );
  const now = Date.now();
  const timeLimitSec = option.minutes * 60;
  // Starting a new exam abandons any unfinished one (it was never submitted, so it never counts).
  const exam = await db().mockExam.create({
    data: {
      enrollmentId: study.enrollment.id,
      questionIds: selection.questionIds,
      questionCount: selection.questionIds.length,
      unseenCount: selection.unseenCount,
      timeLimitSec,
      deadlineAt: new Date(now + timeLimitSec * 1000),
    },
  });
  return payload(exam);
}

/** Pick up an exam that is still running (after a reload). Answers given before the reload are not kept. */
export async function resumeMockExam(): Promise<MockStart | { error: string }> {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const exam = await openExam(study);
  if (!exam) return { error: "That mock exam has ended." };
  return payload(exam);
}

const submitSchema = z.object({
  examId: z.string().min(1).max(40),
  answers: z.array(z.object({ questionId: z.string().min(1).max(40), response: responseSchema.nullable() })).max(500),
});

export async function submitMockExam(input: z.infer<typeof submitSchema>): Promise<MockResult | { error: string }> {
  const user = await requireUser();
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { error: "Those answers could not be read." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const exam = await db().mockExam.findFirst({ where: { id: parsed.data.examId, enrollmentId: study.enrollment.id } });
  if (!exam) return { error: "Mock exam not found." };
  if (exam.submittedAt) return { error: "This mock exam was already submitted." };

  // Claim the exam first so a double submit can't grade it twice.
  const now = new Date();
  const claimed = await db().mockExam.updateMany({ where: { id: exam.id, submittedAt: null }, data: { submittedAt: now } });
  if (claimed.count === 0) return { error: "This mock exam was already submitted." };
  const late = now.getTime() > exam.deadlineAt.getTime() + GRACE_MS;

  const answers = new Map(parsed.data.answers.map((a) => [a.questionId, a.response]));
  const rows = await db().packQuestion.findMany({
    where: { id: { in: exam.questionIds } },
    select: { id: true, revision: true, data: true, objectives: { select: { objectiveId: true, objective: { select: { domain: { select: { key: true, title: true } } } } } } },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const feedback: Array<AnswerFeedback | null> = [];
  const revealed: Array<Omit<AnswerFeedback, "correct" | "score"> | null> = [];
  const domains = new Map<string, { key: string; title: string; points: number; count: number }>();
  let points = 0;
  let answered = 0;
  for (const id of exam.questionIds) {
    const row = byId.get(id);
    if (!row) {
      feedback.push(null);
      revealed.push(null);
      continue;
    }
    const domain = row.objectives[0]?.objective.domain;
    const dRow = domains.get(domain?.key ?? "?") ?? { key: domain?.key ?? "?", title: domain?.title ?? "Other", points: 0, count: 0 };
    dRow.count += 1;
    const response = answers.get(id) ?? null;
    if (response) {
      const f = await gradeAndRecord(study.enrollment.id, row, response as QuestionResponse);
      feedback.push(f);
      revealed.push(null);
      points += f.score;
      dRow.points += f.score;
      answered += 1;
    } else {
      feedback.push(null);
      revealed.push(reveal(questionSchema.parse(row.data)));
    }
    domains.set(dRow.key, dRow);
  }
  const score = exam.questionCount ? points / exam.questionCount : 0;
  await db().mockExam.update({
    where: { id: exam.id },
    data: { score, answered, late, domainScores: [...domains.values()].sort((a, b) => a.key.localeCompare(b.key)) },
  });
  revalidatePath("/", "layout");
  return {
    feedback,
    revealed,
    score,
    late,
    // Mirrors the readiness model: on time, and at least half the questions new to the learner.
    counted: !late && exam.questionCount > 0 && exam.unseenCount / exam.questionCount >= 0.5,
    unseenCount: exam.unseenCount,
    questionCount: exam.questionCount,
  };
}
