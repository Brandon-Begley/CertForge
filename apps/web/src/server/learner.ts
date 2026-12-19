import "server-only";
import { computeStreak, dailySeries, daysBetween, localDateKey, dayOfWeek } from "@certforge/core";
import type { LearningStatus } from "@certforge/database";
import { isLabType, LAB_TYPES } from "@certforge/drills";
import { computeReadiness, readinessTrend, type ReadinessInput, type ReadinessReport } from "@certforge/readiness-engine";
import { cache } from "react";
import { db } from "./db";
import { reviewEvidence } from "./flashcards";
import { mockEvidence } from "./mock";

/** All functions here take the authenticated user's id; callers must obtain it from requireUser(). */

export const getProfile = cache(async (userId: string) => db().userProfile.findUnique({ where: { userId } }));

export interface ObjectiveView {
  id: string;
  key: string;
  title: string;
  verified: boolean;
  status: LearningStatus;
  lastActivityAt: Date | null;
}
export interface DomainView {
  id: string;
  key: string;
  title: string;
  weight: number;
  objectives: ObjectiveView[];
}

/** The learner's active enrollment with the full objective tree and their learning status. */
export const getActiveStudy = cache(async (userId: string) => {
  const profile = await getProfile(userId);
  if (!profile?.activeEnrollmentId) return null;
  const enrollment = await db().enrollment.findFirst({
    where: { id: profile.activeEnrollmentId, userId, pack: { enabled: true } },
    include: {
      pack: {
        include: {
          domains: { where: { retiredAt: null }, orderBy: { sortOrder: "asc" } },
          objectives: { where: { retiredAt: null, parentId: null }, orderBy: { sortOrder: "asc" } },
        },
      },
      progress: true,
    },
  });
  if (!enrollment) return null;
  const progressByObjective = new Map(enrollment.progress.map((p) => [p.objectiveId, p]));
  const domains: DomainView[] = enrollment.pack.domains.map((d) => ({
    id: d.id,
    key: d.key,
    title: d.title,
    weight: d.weight,
    objectives: enrollment.pack.objectives
      .filter((o) => o.domainId === d.id)
      .map((o) => {
        const p = progressByObjective.get(o.id);
        return { id: o.id, key: o.key, title: o.title, verified: o.verification === "verified", status: p?.status ?? "not_started", lastActivityAt: p?.lastActivityAt ?? null };
      }),
  }));
  const manifest = enrollment.pack.manifest as {
    exam: { code: string; revision?: string; durationMinutes?: number; maxQuestions?: number; status: string };
    disclaimer: string;
  };
  return { enrollment, pack: enrollment.pack, manifest, domains, profile: profile! };
});

export type ActiveStudy = NonNullable<Awaited<ReturnType<typeof getActiveStudy>>>;

export async function getStudyActivities(userId: string, since: Date) {
  return db().studyActivity.findMany({
    where: { userId, occurredAt: { gte: since } },
    orderBy: { occurredAt: "desc" },
    include: { objective: { select: { key: true, title: true } } },
  });
}

export interface DashboardData {
  study: ActiveStudy;
  today: string;
  daysUntilExam: number | null;
  isStudyDay: boolean;
  minutesToday: number;
  dailyGoal: number | null;
  weekMinutes: number;
  weekGoal: number | null;
  series: Array<{ date: string; minutes: number }>;
  streak: { current: number; longest: number; includesToday: boolean };
  learning: { completed: number; inProgress: number; total: number };
  domainProgress: Array<{ key: string; title: string; weight: number; completed: number; inProgress: number; total: number }>;
  continueObjective: ObjectiveView | null;
  nextObjective: ObjectiveView | null;
  readiness: ReadinessReport;
  recentActivity: Awaited<ReturnType<typeof getStudyActivities>>;
  hasAnyActivity: boolean;
}

export async function getDashboard(userId: string, now = new Date()): Promise<DashboardData | null> {
  const study = await getActiveStudy(userId);
  if (!study) return null;
  const tz = study.profile.timezone;
  const today = localDateKey(now, tz);

  const since = new Date(now.getTime() - 400 * 86_400_000);
  const activities = await getStudyActivities(userId, since);
  const records = activities.map((a) => ({ occurredAt: a.occurredAt, minutes: a.minutes }));
  const series = dailySeries(records, tz, now, 14);
  const last7 = series.slice(-7);
  const streak = computeStreak(records, tz, now);
  const minutesToday = series[series.length - 1]!.minutes;

  const studyDays = study.profile.studyDays;
  const daily = study.profile.dailyStudyMinutes;
  const isStudyDay = studyDays.length === 0 ? true : studyDays.includes(dayOfWeek(today));
  const studyDaysInLast7 = last7.filter((d) => studyDays.length === 0 || studyDays.includes(dayOfWeek(d.date))).length;

  const all = study.domains.flatMap((d) => d.objectives);
  const learning = {
    completed: all.filter((o) => o.status === "completed").length,
    inProgress: all.filter((o) => o.status === "in_progress").length,
    total: all.length,
  };
  const domainProgress = study.domains.map((d) => ({
    key: d.key,
    title: d.title,
    weight: d.weight,
    completed: d.objectives.filter((o) => o.status === "completed").length,
    inProgress: d.objectives.filter((o) => o.status === "in_progress").length,
    total: d.objectives.length,
  }));

  const ordered = await learningOrder(study);
  const continueObjective =
    all.filter((o) => o.status === "in_progress").sort((a, b) => (b.lastActivityAt?.getTime() ?? 0) - (a.lastActivityAt?.getTime() ?? 0))[0] ?? null;
  const nextObjective = ordered.find((o) => o.status === "not_started") ?? null;

  const exam = study.enrollment.targetExamDate;
  const daysUntilExam = exam ? daysBetween(today, exam.toISOString().slice(0, 10)) : null;

  const readiness = computeReadiness({ now, ...(await readinessEvidence(study)) });

  return {
    study,
    today,
    daysUntilExam,
    isStudyDay,
    minutesToday,
    dailyGoal: daily ?? null,
    weekMinutes: last7.reduce((s, d) => s + d.minutes, 0),
    weekGoal: daily ? daily * studyDaysInLast7 : null,
    series,
    streak,
    learning,
    domainProgress,
    continueObjective,
    nextObjective,
    readiness,
    recentActivity: activities.slice(0, 6),
    hasAnyActivity: activities.length > 0,
  };
}

/**
 * The evidence the readiness model uses: practice answers, submitted mock exams and flashcard reviews.
 * Questions not reviewed by a person count at the model's reduced weight.
 */
export async function readinessEvidence(study: ActiveStudy): Promise<Omit<ReadinessInput, "now">> {
  const attemptRows = await db().questionAttempt.findMany({
    where: { enrollmentId: study.enrollment.id },
    select: { score: true, answeredAt: true, question: { select: { key: true, difficulty: true, reviewStatus: true, objectives: { select: { objective: { select: { key: true } } } } } } },
  });
  const [mockExams, reviews, rounds] = await Promise.all([
    mockEvidence(study.enrollment.id),
    reviewEvidence(study.enrollment.id),
    db().labRound.findMany({
      where: { enrollmentId: study.enrollment.id, lab: { retiredAt: null } },
      select: { id: true, correct: true, total: true, finishedAt: true, lab: { select: { labType: true, objectiveKeys: true, reviewStatus: true } } },
    }),
  ]);
  return {
    domains: study.domains.map((d) => ({ id: d.key, title: d.title, weight: d.weight, objectiveIds: d.objectives.map((o) => o.key) })),
    attempts: attemptRows.map((a) => ({
      questionId: a.question.key,
      objectiveIds: a.question.objectives.map((o) => o.objective.key),
      score: a.score,
      answeredAt: a.answeredAt,
      difficulty: a.question.difficulty,
      reviewed: a.question.reviewStatus === "reviewed",
    })),
    drillRounds: rounds.map((r) => ({
      roundId: r.id,
      objectiveIds: r.lab.objectiveKeys,
      correct: r.correct,
      total: r.total,
      finishedAt: r.finishedAt,
      reviewed: r.lab.reviewStatus === "reviewed" || (isLabType(r.lab.labType) && LAB_TYPES[r.lab.labType].computed),
    })),
    mockExams,
    reviews,
  };
}

/** Readiness at the end of each of the last `days` days (from the first day with evidence), replayed. */
export async function readinessHistory(study: ActiveStudy, now = new Date(), days = 60) {
  const evidence = await readinessEvidence(study);
  const first = Math.min(...evidence.attempts.map((a) => a.answeredAt.getTime()), ...evidence.mockExams.map((m) => m.completedAt.getTime()), now.getTime());
  const start = Math.max(first, now.getTime() - (days - 1) * 86_400_000);
  const instants: Date[] = [];
  for (let t = now.getTime(); t >= start - 86_400_000 + 1; t -= 86_400_000) instants.unshift(new Date(t));
  return readinessTrend(evidence, instants).map((p) => ({ date: localDateKey(p.at, study.profile.timezone), score: p.score, mastery: p.mastery, questions: p.distinctQuestions }));
}

/**
 * Objective order for "next up": the pack's beginner path for learners new to IT (if the pack has one),
 * otherwise the pack's sequential order.
 */
export async function learningOrder(study: ActiveStudy): Promise<ObjectiveView[]> {
  const all = study.domains.flatMap((d) => d.objectives);
  const byKey = new Map(all.map((o) => [o.key, o]));
  const paths = await packLearningPaths(study.pack.id);
  const beginner = study.profile.experienceLevel === "new_to_it" ? paths.find((p) => p.audience === "beginner") : undefined;
  if (!beginner) return all;
  const ordered = beginner.objectiveIds.map((k) => byKey.get(k)).filter((o): o is ObjectiveView => !!o);
  const missing = all.filter((o) => !beginner.objectiveIds.includes(o.key));
  return [...ordered, ...missing];
}

/** Learning paths are kept in the stored manifest's sibling: objectives.json is not stored, so we keep them in coverage? No — stored separately. */
async function packLearningPaths(packRowId: string): Promise<Array<{ id: string; audience: string; objectiveIds: string[] }>> {
  const row = await db().certificationPack.findUnique({ where: { id: packRowId }, select: { learningPaths: true } });
  return (row?.learningPaths as Array<{ id: string; audience: string; objectiveIds: string[] }> | undefined) ?? [];
}

/** For the study tracker pill: whether automatic tracking is on, and minutes studied so far today. */
export async function getTrackerState(study: ActiveStudy, now = new Date()): Promise<{ enabled: boolean; minutesToday: number }> {
  const tz = study.profile.timezone;
  const today = localDateKey(now, tz);
  const rows = await db().studyActivity.findMany({
    where: { userId: study.profile.userId, occurredAt: { gte: new Date(now.getTime() - 2 * 86_400_000) } },
    select: { occurredAt: true, minutes: true },
  });
  return { enabled: study.profile.autoTrackStudy, minutesToday: rows.filter((r) => localDateKey(r.occurredAt, tz) === today).reduce((s, r) => s + r.minutes, 0) };
}
