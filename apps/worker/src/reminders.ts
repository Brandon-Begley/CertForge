/**
 * Builds each learner's reminder snapshot from the database and creates the notifications that are due.
 * Uses the same rules as the dashboard: minutes from study activity (logged or tracked automatically),
 * streaks in the learner's timezone, practice answers from question attempts.
 */
import { addDays, computeStreak, localDateKey } from "@certforge/core";
import type { Db } from "@certforge/database";
import { createNotification, dueReminders, parsePrefs, type LearnerSnapshot } from "@certforge/notifications";

export async function scheduleReminders(db: Db, now: Date): Promise<string[]> {
  const profiles = await db.userProfile.findMany({
    where: { onboardingCompletedAt: { not: null }, activeEnrollmentId: { not: null }, user: { banned: false } },
    select: {
      userId: true,
      timezone: true,
      studyDays: true,
      dailyStudyMinutes: true,
      notificationPrefs: true,
      activeEnrollment: { select: { id: true, targetExamDate: true, pack: { select: { id: true, name: true, examCode: true, enabled: true } } } },
    },
  });
  const deliveryIds: string[] = [];
  for (const p of profiles) {
    const prefs = parsePrefs(p.notificationPrefs);
    const enrollment = p.activeEnrollment;
    if (!enrollment || !enrollment.pack.enabled) continue;
    if (!prefs.dailyReminder && !prefs.weeklySummary && !prefs.examCountdown) continue;

    const tz = p.timezone;
    const today = localDateKey(now, tz);
    const weekStart = addDays(today, -6);
    const since = new Date(now.getTime() - 400 * 86_400_000);
    const activities = await db.studyActivity.findMany({ where: { userId: p.userId, occurredAt: { gte: since } }, select: { occurredAt: true, minutes: true } });
    const byDay = new Map<string, number>();
    for (const a of activities) {
      const k = localDateKey(a.occurredAt, tz);
      byDay.set(k, (byDay.get(k) ?? 0) + a.minutes);
    }
    const minutesToday = byDay.get(today) ?? 0;
    const streak = computeStreak(
      activities.filter((a) => localDateKey(a.occurredAt, tz) !== today),
      tz,
      now,
    ).current;
    const weekDays = [...byDay].filter(([d, m]) => d >= weekStart && d <= today && m > 0);

    const weekSince = new Date(now.getTime() - 8 * 86_400_000);
    const [attempts, completed, next] = await Promise.all([
      db.questionAttempt.findMany({ where: { enrollmentId: enrollment.id, answeredAt: { gte: weekSince } }, select: { answeredAt: true, correct: true } }),
      db.objectiveProgress.findMany({ where: { enrollmentId: enrollment.id, status: "completed", completedAt: { gte: weekSince } }, select: { completedAt: true } }),
      nextObjective(db, enrollment.id, enrollment.pack.id),
    ]);
    const inWeek = (d: Date) => {
      const k = localDateKey(d, tz);
      return k >= weekStart && k <= today;
    };
    const weekAttempts = attempts.filter((a) => inWeek(a.answeredAt));

    const snapshot: LearnerSnapshot = {
      now,
      timeZone: tz,
      prefs,
      studyDays: p.studyDays,
      dailyGoal: p.dailyStudyMinutes,
      minutesToday,
      streak,
      examDate: enrollment.targetExamDate ? enrollment.targetExamDate.toISOString().slice(0, 10) : null,
      certification: enrollment.pack.name,
      nextObjective: next,
      week: {
        minutes: weekDays.reduce((s, [, m]) => s + m, 0),
        activeDays: weekDays.length,
        answered: weekAttempts.length,
        correct: weekAttempts.filter((a) => a.correct).length,
        completedObjectives: completed.filter((c) => c.completedAt && inWeek(c.completedAt)).length,
      },
    };
    for (const r of dueReminders(snapshot)) {
      const created = await createNotification(db, p.userId, { kind: r.kind, title: r.title, body: r.body, href: r.href, dedupeKey: r.dedupeKey });
      if (created) deliveryIds.push(...created.deliveryIds);
    }
  }
  return deliveryIds;
}

/** The objective in progress most recently, else the first one not started (pack order). */
async function nextObjective(db: Db, enrollmentId: string, packRowId: string): Promise<{ key: string; title: string } | null> {
  const inProgress = await db.objectiveProgress.findFirst({
    where: { enrollmentId, status: "in_progress" },
    orderBy: { lastActivityAt: "desc" },
    select: { objective: { select: { key: true, title: true } } },
  });
  if (inProgress) return inProgress.objective;
  const started = await db.objectiveProgress.findMany({ where: { enrollmentId }, select: { objectiveId: true } });
  const first = await db.objective.findFirst({
    where: { packRowId, id: { notIn: started.map((s) => s.objectiveId) } },
    orderBy: [{ domain: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    select: { key: true, title: true },
  });
  return first;
}
