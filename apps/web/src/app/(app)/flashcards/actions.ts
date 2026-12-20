"use server";
import { Prisma } from "@certforge/database";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { deckStats, getScheduler, nextCard, offlineDeck, reviveCard, type DeckStats, type FsrsCard, type OfflineCard, type ServedCard } from "@/server/flashcards";
import { getActiveStudy, type ActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

const scopeSchema = z.string().max(20).nullable();

async function objectiveIdFor(study: ActiveStudy, key: string | null): Promise<string | null | false> {
  if (!key) return null;
  return study.domains.flatMap((d) => d.objectives).find((o) => o.key === key)?.id ?? false;
}

export async function getNextCard(objectiveKey: string | null): Promise<{ card: ServedCard | null; stats: DeckStats } | { error: string }> {
  const user = await requireUser();
  const key = scopeSchema.safeParse(objectiveKey);
  if (!key.success) return { error: "Invalid request." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const objectiveId = await objectiveIdFor(study, key.data);
  if (objectiveId === false) return { error: "Unknown objective." };
  const [card, stats] = await Promise.all([nextCard(study, objectiveId), deckStats(study, objectiveId)]);
  return { card, stats };
}

const rateSchema = z.object({
  ref: z.object({ kind: z.enum(["pack", "personal"]), id: z.string().min(1).max(40) }),
  rating: z.number().int().min(1).max(4),
  reps: z.number().int().min(0).max(100_000),
});

/** Record a rating and reschedule the card. A stale or repeated submit (reps changed) is ignored. */
export async function rateCard(input: z.infer<typeof rateSchema>): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const parsed = rateSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid rating." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const r = await applyRating(study, parsed.data.ref, parsed.data.rating, parsed.data.reps, new Date());
  if (r === "gone") return { error: "That card is no longer available." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Apply one rating at time `at`. Returns "applied", "stale" (the card was rated elsewhere since: reps
 * changed, so this rating is dropped rather than double counted) or "gone" (not this learner's card).
 */
async function applyRating(study: ActiveStudy, ref: { kind: "pack" | "personal"; id: string }, rating: number, reps: number, at: Date): Promise<"applied" | "stale" | "gone"> {
  const e = study.enrollment.id;
  // The card must belong to this learner's certification (or be their own).
  if (ref.kind === "pack") {
    const ok = await db().packFlashcard.count({ where: { id: ref.id, packRowId: study.pack.id, retiredAt: null } });
    if (!ok) return "gone";
  } else {
    const ok = await db().personalFlashcard.count({ where: { id: ref.id, enrollmentId: e } });
    if (!ok) return "gone";
  }

  const s = await getScheduler();
  const existing = await db().flashcardState.findFirst({
    where: ref.kind === "pack" ? { enrollmentId: e, packCardId: ref.id } : { enrollmentId: e, personalCardId: ref.id },
  });
  if ((existing?.reps ?? 0) !== reps) return "stale"; // Already rated from another tab or a double click.
  // A review can't predate the previous one (clock skew on an offline device).
  const now = existing?.lastReviewAt && at < existing.lastReviewAt ? existing.lastReviewAt : at;
  const before: FsrsCard = existing ? reviveCard(existing.card) : (s.newCard({ now }) as FsrsCard);
  const result = s.review({ card: before, grade: rating as never, now });
  const after = result.card;
  const elapsedDays = existing?.lastReviewAt ? (now.getTime() - existing.lastReviewAt.getTime()) / 86_400_000 : 0;
  const data = {
    card: JSON.parse(JSON.stringify(after)) as Prisma.InputJsonValue,
    dueAt: after.dueAt,
    status: String(after.scheduleStatus),
    reps: existing ? existing.reps + 1 : 1,
    lapses: after.lapses,
    lastReviewAt: now,
  };

  try {
    await db().$transaction(async (tx) => {
      let stateId: string;
      if (existing) {
        const updated = await tx.flashcardState.updateMany({ where: { id: existing.id, reps }, data });
        if (updated.count === 0) throw new StaleRating();
        stateId = existing.id;
      } else {
        const created = await tx.flashcardState.create({
          data: { enrollmentId: e, ...(ref.kind === "pack" ? { packCardId: ref.id } : { personalCardId: ref.id }), ...data },
        });
        stateId = created.id;
      }
      await tx.flashcardReview.create({ data: { enrollmentId: e, stateId, rating, elapsedDays, reviewedAt: now } });
    });
  } catch (err) {
    if (err instanceof StaleRating) return "stale";
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return "stale";
    throw err;
  }
  return "applied";
}

/** Cards to keep on this device for offline review (the deck is tied to the active certification). */
export async function getOfflineDeck(objectiveKey: string | null): Promise<{ enrollmentId: string; cards: OfflineCard[] } | { error: string }> {
  const user = await requireUser();
  const key = scopeSchema.safeParse(objectiveKey);
  if (!key.success) return { error: "Invalid request." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const objectiveId = await objectiveIdFor(study, key.data);
  if (objectiveId === false) return { error: "Unknown objective." };
  return { enrollmentId: study.enrollment.id, cards: await offlineDeck(study, objectiveId) };
}

const OFFLINE_MAX_AGE_MS = 14 * 86_400_000;
const syncSchema = z.object({
  enrollmentId: z.string().min(1).max(40),
  reviews: z
    .array(rateSchema.extend({ reviewedAt: z.iso.datetime() }))
    .max(500),
});

/**
 * Apply ratings made offline, oldest first, at the time they were made (clamped to the last 14 days and
 * never in the future). Ratings for another certification than the active one are kept on the device.
 */
export async function syncOfflineReviews(input: z.infer<typeof syncSchema>): Promise<{ applied: number; skipped: number } | { error: string; wrongCertification?: true }> {
  const user = await requireUser();
  const parsed = syncSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid offline reviews." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  if (study.enrollment.id !== parsed.data.enrollmentId) return { error: "These reviews belong to another certification.", wrongCertification: true };
  const now = Date.now();
  let applied = 0;
  let skipped = 0;
  const reviews = [...parsed.data.reviews].sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt));
  for (const r of reviews) {
    const at = new Date(Math.min(now, Math.max(now - OFFLINE_MAX_AGE_MS, new Date(r.reviewedAt).getTime())));
    const result = await applyRating(study, r.ref, r.rating, r.reps, at);
    if (result === "applied") applied++;
    else skipped++;
  }
  if (applied) revalidatePath("/", "layout");
  return { applied, skipped };
}

class StaleRating extends Error {}

const cardSchema = z.object({
  front: z.string().trim().min(1, "Write the front of the card.").max(1000),
  back: z.string().trim().min(1, "Write the back of the card.").max(2000),
  objectiveKey: z.string().max(20).nullable(),
});

export async function addPersonalCard(input: z.infer<typeof cardSchema>): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const parsed = cardSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid card." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const objectiveId = await objectiveIdFor(study, parsed.data.objectiveKey || null);
  if (objectiveId === false) return { error: "Unknown objective." };
  const count = await db().personalFlashcard.count({ where: { enrollmentId: study.enrollment.id } });
  if (count >= 2000) return { error: "You have 2,000 cards, the most allowed. Delete some first." };
  await db().personalFlashcard.create({ data: { enrollmentId: study.enrollment.id, objectiveId, front: parsed.data.front, back: parsed.data.back } });
  revalidatePath("/flashcards");
  return { ok: true };
}

export async function deletePersonalCard(id: string): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const parsed = z.string().min(1).max(40).safeParse(id);
  if (!parsed.success) return { error: "Invalid card." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  await db().personalFlashcard.deleteMany({ where: { id: parsed.data, enrollmentId: study.enrollment.id } });
  revalidatePath("/flashcards");
  return { ok: true };
}
