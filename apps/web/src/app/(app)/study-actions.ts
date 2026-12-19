"use server";
import { revalidatePath } from "next/cache";
import { localDateKey } from "@certforge/core";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

const logSchema = z.object({
  minutes: z.coerce.number().int().min(1, "At least 1 minute").max(720, "At most 12 hours per entry"),
  kind: z.enum(["reading", "video", "practice", "flashcards", "lab", "mock_exam", "review", "other"]),
  objectiveId: z.preprocess((v) => (v === "" || v == null ? null : v), z.string().nullable()),
  /** Local date/time from <input type="datetime-local">, interpreted as UTC offset supplied by the client. */
  occurredAt: z.preprocess((v) => (v === "" || v == null ? null : v), z.string().datetime({ offset: true }).nullable()),
  note: z.string().trim().max(500).optional(),
});

export async function logStudyActivity(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = logSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const v = parsed.data;
  const study = await getActiveStudy(user.id);
  if (!study) return { message: "Choose a certification first." };

  // The objective must belong to the learner's active certification.
  let objectiveId: string | null = null;
  if (v.objectiveId) {
    const ok = study.domains.some((d) => d.objectives.some((o) => o.id === v.objectiveId));
    if (!ok) return { message: "Unknown objective." };
    objectiveId = v.objectiveId;
  }
  const occurredAt = v.occurredAt ? new Date(v.occurredAt) : new Date();
  if (occurredAt.getTime() > Date.now() + 5 * 60_000) return { message: "Study time cannot be in the future.", errors: { occurredAt: "In the future" } };
  if (occurredAt.getTime() < Date.now() - 365 * 86_400_000) return { message: "Entries older than a year are not accepted.", errors: { occurredAt: "Too old" } };

  const d = db();
  await d.$transaction(async (tx) => {
    await tx.studyActivity.create({
      data: { userId: user.id, enrollmentId: study.enrollment.id, objectiveId, kind: v.kind, minutes: v.minutes, note: v.note || null, occurredAt },
    });
    if (objectiveId) {
      // Studying an objective marks it in progress (never completed, and never mastery).
      const existing = await tx.objectiveProgress.findUnique({ where: { enrollmentId_objectiveId: { enrollmentId: study.enrollment.id, objectiveId } } });
      if (!existing) {
        await tx.objectiveProgress.create({ data: { enrollmentId: study.enrollment.id, objectiveId, status: "in_progress", startedAt: occurredAt, lastActivityAt: occurredAt } });
      } else {
        await tx.objectiveProgress.update({
          where: { id: existing.id },
          data: { lastActivityAt: occurredAt, ...(existing.status === "not_started" ? { status: "in_progress", startedAt: occurredAt } : {}) },
        });
      }
    }
  });
  revalidatePath("/", "layout");
  return { ok: true, message: `Logged ${v.minutes} minutes.` };
}

const statusSchema = z.object({ objectiveId: z.string().min(1), status: z.enum(["not_started", "in_progress", "completed"]) });

export async function setObjectiveStatus(form: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = statusSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { objectiveId, status } = parsed.data;
  const study = await getActiveStudy(user.id);
  if (!study || !study.domains.some((d) => d.objectives.some((o) => o.id === objectiveId))) return;
  const now = new Date();
  await db().objectiveProgress.upsert({
    where: { enrollmentId_objectiveId: { enrollmentId: study.enrollment.id, objectiveId } },
    create: { enrollmentId: study.enrollment.id, objectiveId, status, startedAt: status === "not_started" ? null : now, completedAt: status === "completed" ? now : null, lastActivityAt: now },
    update: { status, completedAt: status === "completed" ? now : null, lastActivityAt: now, ...(status === "not_started" ? { startedAt: null } : {}) },
  });
  revalidatePath("/", "layout");
}

export async function deleteStudyActivity(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  // deleteMany with userId guarantees users can only delete their own entries.
  await db().studyActivity.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/", "layout");
}

/**
 * Mark an outside resource (video, article...) as watched/read, or unmark it. Watching something linked to
 * an objective moves that objective to "in progress"; it never completes it and never counts as mastery.
 */
export async function toggleResourceDone(form: FormData): Promise<void> {
  const user = await requireUser();
  const resourceId = String(form.get("resourceId") ?? "");
  const study = await getActiveStudy(user.id);
  if (!study || !resourceId) return;
  const d = db();
  const resource = await d.packResource.findFirst({
    where: { id: resourceId, packRowId: study.pack.id, retiredAt: null },
    select: { id: true, title: true, format: true, estimatedMinutes: true, objectives: { select: { objectiveId: true } } },
  });
  if (!resource) return;
  const enrollmentId = study.enrollment.id;
  await d.$transaction(async (tx) => {
    const existing = await tx.resourceProgress.findUnique({ where: { enrollmentId_resourceId: { enrollmentId, resourceId } } });
    const autoKey = `res:${enrollmentId}:${resourceId}`;
    if (existing) {
      await tx.resourceProgress.delete({ where: { id: existing.id } });
      // Un-ticking also takes back the watch time that ticking added.
      await tx.studyActivity.deleteMany({ where: { userId: user.id, autoKey } });
      return;
    }
    await tx.resourceProgress.create({ data: { enrollmentId, resourceId } });
    const now = new Date();
    if (study.profile.autoTrackStudy && resource.estimatedMinutes && resource.estimatedMinutes > 0) {
      await tx.studyActivity.upsert({
        where: { autoKey },
        create: {
          userId: user.id,
          enrollmentId,
          objectiveId: resource.objectives[0]?.objectiveId ?? null,
          kind: resource.format === "video" ? "video" : "reading",
          minutes: Math.min(resource.estimatedMinutes, 240),
          note: resource.title,
          occurredAt: now,
          source: "automatic",
          autoKey,
        },
        update: {},
      });
    }
    for (const { objectiveId } of resource.objectives) {
      const progress = await tx.objectiveProgress.findUnique({ where: { enrollmentId_objectiveId: { enrollmentId, objectiveId } } });
      if (!progress) await tx.objectiveProgress.create({ data: { enrollmentId, objectiveId, status: "in_progress", startedAt: now, lastActivityAt: now } });
      else await tx.objectiveProgress.update({ where: { id: progress.id }, data: { lastActivityAt: now, ...(progress.status === "not_started" ? { status: "in_progress", startedAt: now } : {}) } });
    }
  });
  revalidatePath("/", "layout");
}

/** Toggle "read" on a lesson of the active certification. Reading starts the lesson's objectives. */
export async function toggleLessonRead(form: FormData): Promise<void> {
  const user = await requireUser();
  const lessonId = z.string().min(1).max(40).safeParse(form.get("lessonId"));
  if (!lessonId.success) return;
  const study = await getActiveStudy(user.id);
  if (!study) return;
  const lesson = await db().packLesson.findFirst({
    where: { id: lessonId.data, packRowId: study.pack.id, retiredAt: null },
    select: { id: true, revision: true, objectives: { select: { objectiveId: true } } },
  });
  if (!lesson) return;
  const enrollmentId = study.enrollment.id;
  const now = new Date();
  await db().$transaction(async (tx) => {
    const existing = await tx.lessonProgress.findUnique({ where: { enrollmentId_lessonId: { enrollmentId, lessonId: lesson.id } } });
    if (existing && existing.revision >= lesson.revision) {
      await tx.lessonProgress.delete({ where: { id: existing.id } });
      return;
    }
    await tx.lessonProgress.upsert({
      where: { enrollmentId_lessonId: { enrollmentId, lessonId: lesson.id } },
      create: { enrollmentId, lessonId: lesson.id, revision: lesson.revision },
      update: { revision: lesson.revision, completedAt: now },
    });
    for (const { objectiveId } of lesson.objectives) {
      await tx.objectiveProgress.upsert({
        where: { enrollmentId_objectiveId: { enrollmentId, objectiveId } },
        create: { enrollmentId, objectiveId, status: "in_progress", startedAt: now, lastActivityAt: now },
        update: { lastActivityAt: now },
      });
      await tx.objectiveProgress.updateMany({ where: { enrollmentId, objectiveId, status: "not_started" }, data: { status: "in_progress", startedAt: now } });
    }
  });
  revalidatePath("/", "layout");
}

const heartbeatSchema = z.object({
  kind: z.enum(["reading", "practice", "flashcards", "lab"]),
  objectiveKey: z.string().max(20).nullable(),
});

export interface HeartbeatResult {
  tracking: boolean;
  minutesToday: number;
}

/**
 * Automatic study tracking. The browser calls this once per minute of *active* time (page visible and
 * the learner interacted within the last few minutes) on lessons and practice. Each call adds one minute
 * to a single row per (local day, kind, objective). A per-user lock and a 50-second floor stop two open
 * tabs from counting the same minute twice. Nothing is revalidated, so the page does not re-render.
 */
export async function studyHeartbeat(input: { kind: "reading" | "practice" | "flashcards" | "lab"; objectiveKey: string | null }): Promise<HeartbeatResult> {
  const user = await requireUser();
  const parsed = heartbeatSchema.safeParse(input);
  const study = await getActiveStudy(user.id);
  if (!parsed.success || !study) return { tracking: false, minutesToday: 0 };
  const tz = study.profile.timezone;
  const now = new Date();
  const today = localDateKey(now, tz);
  if (!study.profile.autoTrackStudy) return { tracking: false, minutesToday: await minutesOn(user.id, today, tz, now) };

  const objective = parsed.data.objectiveKey ? study.domains.flatMap((d) => d.objectives).find((o) => o.key === parsed.data.objectiveKey) : undefined;
  const objectiveId = objective?.id ?? null;
  const enrollmentId = study.enrollment.id;
  const autoKey = `auto:${user.id}:${today}:${parsed.data.kind}:${objectiveId ?? "-"}`;

  await db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"heartbeat:" + user.id}))`;
    const last = await tx.studyActivity.findFirst({
      where: { userId: user.id, source: "automatic", autoKey: { startsWith: `auto:${user.id}:` } },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    });
    if (last && now.getTime() - last.updatedAt.getTime() < 50_000) return;
    await tx.studyActivity.upsert({
      where: { autoKey },
      create: { userId: user.id, enrollmentId, objectiveId, kind: parsed.data.kind, minutes: 1, occurredAt: now, source: "automatic", autoKey },
      update: { minutes: { increment: 1 } },
    });
    if (objectiveId) {
      await tx.objectiveProgress.upsert({
        where: { enrollmentId_objectiveId: { enrollmentId, objectiveId } },
        create: { enrollmentId, objectiveId, status: "in_progress", startedAt: now, lastActivityAt: now },
        update: { lastActivityAt: now },
      });
      await tx.objectiveProgress.updateMany({ where: { enrollmentId, objectiveId, status: "not_started" }, data: { status: "in_progress", startedAt: now } });
    }
  });
  return { tracking: true, minutesToday: await minutesOn(user.id, today, tz, now) };
}

async function minutesOn(userId: string, day: string, tz: string, now: Date): Promise<number> {
  const rows = await db().studyActivity.findMany({
    where: { userId, occurredAt: { gte: new Date(now.getTime() - 2 * 86_400_000) } },
    select: { occurredAt: true, minutes: true },
  });
  return rows.filter((r) => localDateKey(r.occurredAt, tz) === day).reduce((s, r) => s + r.minutes, 0);
}

/** Seconds per stretch of video tracked as "played". */
const SEGMENT = 10;
/** Share of a video's stretches that must have played before it counts as watched. */
const WATCHED_SHARE = 0.8;

const videoSchema = z.object({
  resourceId: z.string().min(1).max(40),
  durationSeconds: z.number().int().min(1).max(24 * 3600),
  segments: z.array(z.number().int().min(0).max(24 * 360)).max(24 * 360),
  /** True once per minute of actual playback in a visible tab. */
  minute: z.boolean(),
});

export interface VideoProgressResult {
  watchedPercent: number;
  done: boolean;
  minutesToday: number;
}

/**
 * Measured video watching. The in-app player (youtube-nocookie.com) reports which 10-second stretches have
 * played and, once per minute of playback while the tab is visible, adds a study minute. A video counts as
 * watched when 80% of it has played; that mark is recorded as verified, unlike a hand-ticked one.
 */
export async function videoProgress(input: z.input<typeof videoSchema>): Promise<VideoProgressResult | null> {
  const user = await requireUser();
  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) return null;
  const v = parsed.data;
  const study = await getActiveStudy(user.id);
  if (!study) return null;
  const resource = await db().packResource.findFirst({
    where: { id: v.resourceId, packRowId: study.pack.id, retiredAt: null, embedYoutubeId: { not: null } },
    select: { id: true, objectives: { select: { objectiveId: true } } },
  });
  if (!resource) return null;
  const enrollmentId = study.enrollment.id;
  const tz = study.profile.timezone;
  const now = new Date();
  const today = localDateKey(now, tz);
  const total = Math.ceil(v.durationSeconds / SEGMENT);
  const objectiveId = resource.objectives[0]?.objectiveId ?? null;

  const result = await db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"heartbeat:" + user.id}))`;
    const watch = await tx.videoWatch.findUnique({ where: { enrollmentId_resourceId: { enrollmentId, resourceId: resource.id } } });
    const segments = [...new Set([...(watch?.segments ?? []), ...v.segments.filter((s) => s < total)])].sort((a, b) => a - b);
    // At most one minute per 50 seconds, whatever the browser claims.
    const countMinute = v.minute && (!watch?.lastMinuteAt || now.getTime() - watch.lastMinuteAt.getTime() >= 50_000);
    await tx.videoWatch.upsert({
      where: { enrollmentId_resourceId: { enrollmentId, resourceId: resource.id } },
      create: { enrollmentId, resourceId: resource.id, segments, durationSeconds: v.durationSeconds, secondsPlayed: countMinute ? 60 : 0, lastMinuteAt: countMinute ? now : null },
      update: { segments, durationSeconds: v.durationSeconds, ...(countMinute ? { secondsPlayed: { increment: 60 }, lastMinuteAt: now } : {}) },
    });
    if (countMinute && study.profile.autoTrackStudy) {
      const autoKey = `auto:${user.id}:${today}:video:${objectiveId ?? "-"}`;
      await tx.studyActivity.upsert({
        where: { autoKey },
        create: { userId: user.id, enrollmentId, objectiveId, kind: "video", minutes: 1, occurredAt: now, source: "automatic", autoKey },
        update: { minutes: { increment: 1 } },
      });
    }
    const share = segments.length / total;
    let done = false;
    if (share >= WATCHED_SHARE) {
      done = true;
      const existing = await tx.resourceProgress.findUnique({ where: { enrollmentId_resourceId: { enrollmentId, resourceId: resource.id } } });
      if (!existing) await tx.resourceProgress.create({ data: { enrollmentId, resourceId: resource.id, verified: true } });
      else if (!existing.verified) await tx.resourceProgress.update({ where: { id: existing.id }, data: { verified: true } });
    }
    if (countMinute || done) {
      for (const { objectiveId: oid } of resource.objectives) {
        await tx.objectiveProgress.upsert({
          where: { enrollmentId_objectiveId: { enrollmentId, objectiveId: oid } },
          create: { enrollmentId, objectiveId: oid, status: "in_progress", startedAt: now, lastActivityAt: now },
          update: { lastActivityAt: now },
        });
        await tx.objectiveProgress.updateMany({ where: { enrollmentId, objectiveId: oid, status: "not_started" }, data: { status: "in_progress", startedAt: now } });
      }
    }
    return { watchedPercent: Math.min(100, Math.floor(share * 100)), done };
  });
  return { ...result, minutesToday: await minutesOn(user.id, today, tz, now) };
}
