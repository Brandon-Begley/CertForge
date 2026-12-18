import "server-only";
import { mockTimeLimitMinutes } from "@certforge/certification-engine";
import { DEFAULT_MODEL } from "@certforge/readiness-engine";
import { db } from "./db";
import type { ActiveStudy } from "./learner";

export interface MockSize {
  key: "short" | "full";
  label: string;
  questions: number;
  minutes: number;
}

/** Mock exam lengths for a pack: a short one, and one as long as the real exam (capped by the pool). */
export function mockSizes(study: ActiveStudy, poolSize: number): MockSize[] {
  const exam = study.manifest.exam;
  const fullCount = Math.min(exam.maxQuestions ?? 90, poolSize);
  const shortCount = Math.min(30, poolSize);
  const out: MockSize[] = [{ key: "short", label: "Short", questions: shortCount, minutes: mockTimeLimitMinutes(shortCount, exam) }];
  if (fullCount > shortCount) out.push({ key: "full", label: "Full length", questions: fullCount, minutes: mockTimeLimitMinutes(fullCount, exam) });
  return out;
}

/** Submitted mock exams in the form the readiness model takes. Late submissions don't count. */
export async function mockEvidence(enrollmentId: string) {
  const rows = await db().mockExam.findMany({
    where: { enrollmentId, submittedAt: { not: null }, late: false, score: { not: null } },
    select: { submittedAt: true, score: true, questionCount: true, unseenCount: true },
  });
  return rows.map((r) => ({ completedAt: r.submittedAt!, score: r.score!, questionCount: r.questionCount, unseenCount: r.unseenCount }));
}

export const MIN_UNSEEN_SHARE = DEFAULT_MODEL.minMockUnseenShare;
