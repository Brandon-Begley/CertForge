import "server-only";
import { APP_VERSION } from "@certforge/core";
import { verifyPassword } from "better-auth/crypto";
import { db } from "./db";

/**
 * Everything CertForge stores about one person, as plain JSON they can keep or move elsewhere.
 * Pack content is referenced by its stable pack keys (pack id, exam code, item key), not database row ids,
 * so an export still means something on another server. Notification channel secrets (webhook URLs,
 * tokens, push subscriptions) are never included; only their non-secret label and hint.
 */
export async function exportUserData(userId: string) {
  const d = db();
  const user = await d.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, username: true, displayUsername: true, email: true, role: true, createdAt: true },
  });
  const [profile, priorCertifications, enrollments, activities, notifications, channels] = await Promise.all([
    d.userProfile.findUnique({
      where: { userId },
      select: { timezone: true, experienceLevel: true, studyDays: true, dailyStudyMinutes: true, theme: true, notificationPrefs: true, autoTrackStudy: true, newCardsPerDay: true, onboardingCompletedAt: true, activeEnrollmentId: true },
    }),
    d.priorCertification.findMany({ where: { userId }, select: { name: true, earnedOn: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
    d.enrollment.findMany({
      where: { userId },
      orderBy: { startedAt: "asc" },
      select: {
        id: true,
        status: true,
        targetExamDate: true,
        startedAt: true,
        completedAt: true,
        pack: { select: { packId: true, examCode: true, name: true, version: true } },
        progress: { select: { status: true, startedAt: true, completedAt: true, lastActivityAt: true, objective: { select: { key: true, title: true } } } },
        lessonsRead: { select: { revision: true, completedAt: true, lesson: { select: { key: true, title: true } } } },
        resourcesDone: { select: { completedAt: true, verified: true, resource: { select: { key: true, title: true, url: true } } } },
        videoWatches: { select: { durationSeconds: true, secondsPlayed: true, lastMinuteAt: true, resource: { select: { key: true, title: true } } } },
        attempts: { orderBy: { answeredAt: "asc" }, select: { revision: true, score: true, correct: true, response: true, answeredAt: true, question: { select: { key: true } } } },
        mockExams: { orderBy: { startedAt: "asc" }, select: { questionCount: true, timeLimitSec: true, startedAt: true, submittedAt: true, score: true, answered: true, late: true, domainScores: true, diagnostic: true } },
        labRounds: { orderBy: { finishedAt: "asc" }, select: { correct: true, total: true, seconds: true, finishedAt: true, lab: { select: { key: true, title: true } } } },
        personalCards: { select: { front: true, back: true, createdAt: true, objective: { select: { key: true } } } },
        cardStates: {
          select: {
            dueAt: true,
            status: true,
            reps: true,
            lapses: true,
            lastReviewAt: true,
            suspended: true,
            packCard: { select: { key: true } },
            personalCard: { select: { front: true } },
            reviews: { orderBy: { reviewedAt: "asc" }, select: { rating: true, elapsedDays: true, reviewedAt: true } },
          },
        },
      },
    }),
    d.studyActivity.findMany({
      where: { userId },
      orderBy: { occurredAt: "asc" },
      select: { kind: true, minutes: true, note: true, occurredAt: true, source: true, enrollmentId: true, objective: { select: { key: true } } },
    }),
    d.notification.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { kind: true, title: true, body: true, href: true, readAt: true, createdAt: true } }),
    // Never the encrypted `secret` column.
    d.notificationChannel.findMany({ where: { userId }, select: { kind: true, label: true, hint: true, enabled: true, createdAt: true } }),
  ]);

  return {
    format: "certforge-user-export",
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    certforgeVersion: APP_VERSION,
    account: user,
    profile,
    priorCertifications,
    enrollments: enrollments.map((e) => ({
      ...e,
      active: profile?.activeEnrollmentId === e.id,
      studyActivities: activities.filter((a) => a.enrollmentId === e.id).map(({ enrollmentId: _, ...a }) => a),
    })),
    otherStudyActivities: activities.filter((a) => !a.enrollmentId).map(({ enrollmentId: _, ...a }) => a),
    notifications,
    notificationChannels: channels,
  };
}

export type DeleteAccountResult = { ok: true } | { ok: false; reason: "password" | "last_admin" | "no_password" };

/**
 * Permanently delete a person's account and everything attached to it (enrolments, progress, answers,
 * flashcards, notifications, channels; the schema cascades from the user row). Requires their current
 * password. The last active administrator cannot delete themselves, so the server is never left without one.
 */
export async function deleteOwnAccount(userId: string, password: string): Promise<DeleteAccountResult> {
  const d = db();
  const [user, credential] = await Promise.all([
    d.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } }),
    d.account.findFirst({ where: { userId, providerId: "credential" }, select: { password: true } }),
  ]);
  if (!credential?.password) return { ok: false, reason: "no_password" };
  if (!(await verifyPassword({ hash: credential.password, password }))) return { ok: false, reason: "password" };
  if (user.role === "admin") {
    const others = await d.user.count({ where: { role: "admin", banned: false, id: { not: userId } } });
    if (others === 0) return { ok: false, reason: "last_admin" };
  }
  await d.user.delete({ where: { id: userId } });
  return { ok: true };
}
