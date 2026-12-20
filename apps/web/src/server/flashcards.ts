import "server-only";
import { localDateKey } from "@certforge/core";
import { DefaultScheduler, Rating } from "ts-fsrs";
import { db } from "./db";
import type { ActiveStudy } from "./learner";

/**
 * Flashcards with FSRS spaced repetition (ts-fsrs). A card's memory state is created on its first review;
 * until then it is "new". Each day the learner meets at most `newCardsPerDay` new cards, after all due ones.
 */

type Scheduler = Awaited<ReturnType<typeof makeScheduler>>;
export type FsrsCard = Parameters<Scheduler["review"]>[0]["card"];

let scheduler: Promise<Scheduler> | null = null;
export function getScheduler(): Promise<Scheduler> {
  scheduler ??= makeScheduler();
  return scheduler;
}

function makeScheduler() {
  return DefaultScheduler({
    version: "FSRS-7",
    desiredRetention: 0.9,
    enableShortTerm: true,
    learningSteps: ["1m", "10m"],
    relearningSteps: ["10m"],
    enableFuzz: true,
    maximumInterval: 365,
  });
}

/** Restore a card stored as JSON (dates come back as strings). */
export function reviveCard(json: unknown): FsrsCard {
  const c = { ...(json as Record<string, unknown>) };
  c.dueAt = new Date(c.dueAt as string);
  c.lastReviewAt = c.lastReviewAt ? new Date(c.lastReviewAt as string) : null;
  return c as unknown as FsrsCard;
}

/** "1 min", "10 min", "14 h", "5 d", "3 mo", "1.2 y". */
export function intervalLabel(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  if (d < 31) return `${d} d`;
  const mo = Math.round(d / 30.4);
  if (mo < 12) return `${mo} mo`;
  return `${Math.round((d / 365) * 10) / 10} y`;
}

export interface CardRef {
  kind: "pack" | "personal";
  id: string;
}

export interface ServedCard {
  ref: CardRef;
  front: string;
  back: string;
  objectiveKey: string | null;
  objectiveTitle: string | null;
  /** AI-drafted pack card no person has reviewed yet. */
  draft: boolean;
  personal: boolean;
  /** "new" for a card never reviewed. */
  status: string;
  /** Reviews so far; sent back with the rating so a double submit is ignored. */
  reps: number;
  /** Next interval per rating, e.g. { 1: "1 min", 3: "5 d" }. */
  intervals: Record<number, string>;
}

export interface DeckStats {
  due: number;
  newToday: number;
  newLeft: number;
  unseen: number;
  total: number;
  reviewedToday: number;
  /** Next time something becomes due, if nothing is due now. */
  nextDueAt: Date | null;
  newPerDay: number;
}

/** States whose card still exists in the pack (or is the learner's own). */
const LIVE = { OR: [{ packCard: { retiredAt: null } }, { personalCardId: { not: null } }] };

function scopeFilters(objectiveId: string | null) {
  return {
    pack: objectiveId ? { objectives: { some: { objectiveId } } } : {},
    personal: objectiveId ? { objectiveId } : {},
  };
}

async function newIntroducedToday(study: ActiveStudy, now: Date): Promise<number> {
  const recent = await db().flashcardState.findMany({
    where: { enrollmentId: study.enrollment.id, createdAt: { gte: new Date(now.getTime() - 36 * 3_600_000) } },
    select: { createdAt: true },
  });
  const today = localDateKey(now, study.profile.timezone);
  return recent.filter((r) => localDateKey(r.createdAt, study.profile.timezone) === today).length;
}

export async function deckStats(study: ActiveStudy, objectiveId: string | null, now = new Date()): Promise<DeckStats> {
  const e = study.enrollment.id;
  const f = scopeFilters(objectiveId);
  const stateScope = objectiveId ? { OR: [{ packCard: f.pack }, { personalCard: f.personal }] } : {};
  const [due, packTotal, personalTotal, packUnseen, personalUnseen, newToday, reviews, next] = await Promise.all([
    db().flashcardState.count({ where: { enrollmentId: e, suspended: false, dueAt: { lte: now }, AND: [stateScope, LIVE] } }),
    db().packFlashcard.count({ where: { packRowId: study.pack.id, retiredAt: null, ...f.pack } }),
    db().personalFlashcard.count({ where: { enrollmentId: e, ...f.personal } }),
    db().packFlashcard.count({ where: { packRowId: study.pack.id, retiredAt: null, ...f.pack, states: { none: { enrollmentId: e } } } }),
    db().personalFlashcard.count({ where: { enrollmentId: e, ...f.personal, state: null } }),
    newIntroducedToday(study, now),
    db().flashcardReview.findMany({ where: { enrollmentId: e, reviewedAt: { gte: new Date(now.getTime() - 36 * 3_600_000) } }, select: { reviewedAt: true } }),
    db().flashcardState.findFirst({ where: { enrollmentId: e, suspended: false, dueAt: { gt: now }, AND: [stateScope, LIVE] }, orderBy: { dueAt: "asc" }, select: { dueAt: true } }),
  ]);
  const today = localDateKey(now, study.profile.timezone);
  const unseen = packUnseen + personalUnseen;
  const newPerDay = study.profile.newCardsPerDay;
  return {
    due,
    newToday,
    newLeft: Math.min(unseen, Math.max(0, newPerDay - newToday)),
    unseen,
    total: packTotal + personalTotal,
    reviewedToday: reviews.filter((r) => localDateKey(r.reviewedAt, study.profile.timezone) === today).length,
    nextDueAt: next?.dueAt ?? null,
    newPerDay,
  };
}

/** How far ahead a learning card may be shown when nothing else is left (so "Again" cards come back). */
const LEARN_AHEAD_MS = 20 * 60_000;

/** The next card to show: due cards (oldest first), then new cards within today's limit, then learning cards due soon. */
export async function nextCard(study: ActiveStudy, objectiveId: string | null, now = new Date()): Promise<ServedCard | null> {
  const e = study.enrollment.id;
  const f = scopeFilters(objectiveId);
  const stateScope = objectiveId ? { OR: [{ packCard: f.pack }, { personalCard: f.personal }] } : {};
  const stateSelect = {
    id: true,
    card: true,
    status: true,
    reps: true,
    packCard: { select: { id: true, front: true, back: true, reviewStatus: true, objectives: { select: { objective: { select: { key: true, title: true } } }, take: 1 } } },
    personalCard: { select: { id: true, front: true, back: true, objective: { select: { key: true, title: true } } } },
  } as const;

  let state = await db().flashcardState.findFirst({
    where: { enrollmentId: e, suspended: false, dueAt: { lte: now }, AND: [stateScope, LIVE] },
    orderBy: { dueAt: "asc" },
    select: stateSelect,
  });

  if (!state) {
    const stats = await deckStats(study, objectiveId, now);
    if (stats.newLeft > 0) {
      const fresh = await pickNewCard(study, objectiveId);
      if (fresh) return fresh;
    }
    state = await db().flashcardState.findFirst({
      where: { enrollmentId: e, suspended: false, status: { in: ["learning", "relearning"] }, dueAt: { lte: new Date(now.getTime() + LEARN_AHEAD_MS) }, AND: [stateScope, LIVE] },
      orderBy: { dueAt: "asc" },
      select: stateSelect,
    });
  }
  if (!state) return null;

  const s = await getScheduler();
  const card = reviveCard(state.card);
  const reviewAt = new Date(Math.max(now.getTime(), card.dueAt.getTime()));
  const intervals = previewIntervals(s, card, reviewAt);
  if (state.packCard) {
    const o = state.packCard.objectives[0]?.objective;
    return {
      ref: { kind: "pack", id: state.packCard.id },
      front: state.packCard.front,
      back: state.packCard.back,
      objectiveKey: o?.key ?? null,
      objectiveTitle: o?.title ?? null,
      draft: state.packCard.reviewStatus !== "reviewed",
      personal: false,
      status: state.status,
      reps: state.reps,
      intervals,
    };
  }
  const p = state.personalCard!;
  return {
    ref: { kind: "personal", id: p.id },
    front: p.front,
    back: p.back,
    objectiveKey: p.objective?.key ?? null,
    objectiveTitle: p.objective?.title ?? null,
    draft: false,
    personal: true,
    status: state.status,
    reps: state.reps,
    intervals,
  };
}

function previewIntervals(s: Scheduler, card: FsrsCard, at: Date): Record<number, string> {
  const out: Record<number, string> = {};
  for (const p of s.preview({ card, now: at })) out[p.grade] = intervalLabel(p.card.dueAt.getTime() - at.getTime());
  return out;
}

/** New cards: your own first, then pack cards for objectives you've started, then in pack order. */
async function pickNewCard(study: ActiveStudy, objectiveId: string | null): Promise<ServedCard | null> {
  const e = study.enrollment.id;
  const f = scopeFilters(objectiveId);
  const s = await getScheduler();
  const now = new Date();
  const fresh = s.newCard({ now });
  const intervals = previewIntervals(s, fresh as FsrsCard, now);

  const mine = await db().personalFlashcard.findFirst({
    where: { enrollmentId: e, state: null, ...f.personal },
    orderBy: { createdAt: "asc" },
    select: { id: true, front: true, back: true, objective: { select: { key: true, title: true } } },
  });
  if (mine) {
    return { ref: { kind: "personal", id: mine.id }, front: mine.front, back: mine.back, objectiveKey: mine.objective?.key ?? null, objectiveTitle: mine.objective?.title ?? null, draft: false, personal: true, status: "new", reps: 0, intervals };
  }

  const started = new Set(
    study.domains
      .flatMap((d) => d.objectives)
      .filter((o) => o.status !== "not_started")
      .map((o) => o.id),
  );
  const candidates = await db().packFlashcard.findMany({
    where: { packRowId: study.pack.id, retiredAt: null, ...f.pack, states: { none: { enrollmentId: e } } },
    orderBy: { sortOrder: "asc" },
    take: 500,
    select: { id: true, objectives: { select: { objectiveId: true }, take: 1 } },
  });
  if (candidates.length === 0) return null;
  const pick = candidates.find((c) => c.objectives.some((o) => started.has(o.objectiveId))) ?? candidates[0]!;
  const card = await db().packFlashcard.findUniqueOrThrow({
    where: { id: pick.id },
    select: { id: true, front: true, back: true, reviewStatus: true, objectives: { select: { objective: { select: { key: true, title: true } } }, take: 1 } },
  });
  const o = card.objectives[0]?.objective;
  return { ref: { kind: "pack", id: card.id }, front: card.front, back: card.back, objectiveKey: o?.key ?? null, objectiveTitle: o?.title ?? null, draft: card.reviewStatus !== "reviewed", personal: false, status: "new", reps: 0, intervals };
}

/** Flashcard reviews in the form the readiness model takes. */
export async function reviewEvidence(enrollmentId: string) {
  const rows = await db().flashcardReview.findMany({
    where: { enrollmentId },
    orderBy: { reviewedAt: "desc" },
    take: 5000,
    select: { reviewedAt: true, rating: true, elapsedDays: true },
  });
  return rows.map((r) => ({ reviewedAt: r.reviewedAt, recalled: r.rating > Rating.Again, elapsedDays: r.elapsedDays }));
}

/** How far ahead cards are saved for offline review, and the most saved at once. */
export const OFFLINE_AHEAD_MS = 24 * 3_600_000;
export const OFFLINE_DECK_MAX = 120;

export interface OfflineCard extends Omit<ServedCard, "intervals"> {
  /** When the card becomes due (ISO); null for a new card. */
  dueAt: string | null;
}

/**
 * Cards to keep on the device for offline review: everything due within the next day (oldest first), then
 * today's remaining new cards in the same order review would introduce them. Ratings made offline are
 * synced later with their real review times (see syncOfflineReviews).
 */
export async function offlineDeck(study: ActiveStudy, objectiveId: string | null, now = new Date()): Promise<OfflineCard[]> {
  const e = study.enrollment.id;
  const f = scopeFilters(objectiveId);
  const stateScope = objectiveId ? { OR: [{ packCard: f.pack }, { personalCard: f.personal }] } : {};
  const [states, stats] = await Promise.all([
    db().flashcardState.findMany({
      where: { enrollmentId: e, suspended: false, dueAt: { lte: new Date(now.getTime() + OFFLINE_AHEAD_MS) }, AND: [stateScope, LIVE] },
      orderBy: { dueAt: "asc" },
      take: OFFLINE_DECK_MAX,
      select: {
        dueAt: true,
        status: true,
        reps: true,
        packCard: { select: { id: true, front: true, back: true, reviewStatus: true, objectives: { select: { objective: { select: { key: true, title: true } } }, take: 1 } } },
        personalCard: { select: { id: true, front: true, back: true, objective: { select: { key: true, title: true } } } },
      },
    }),
    deckStats(study, objectiveId, now),
  ]);
  const out: OfflineCard[] = states.map((s) => {
    if (s.packCard) {
      const o = s.packCard.objectives[0]?.objective;
      return { ref: { kind: "pack", id: s.packCard.id }, front: s.packCard.front, back: s.packCard.back, objectiveKey: o?.key ?? null, objectiveTitle: o?.title ?? null, draft: s.packCard.reviewStatus !== "reviewed", personal: false, status: s.status, reps: s.reps, dueAt: s.dueAt.toISOString() };
    }
    const p = s.personalCard!;
    return { ref: { kind: "personal", id: p.id }, front: p.front, back: p.back, objectiveKey: p.objective?.key ?? null, objectiveTitle: p.objective?.title ?? null, draft: false, personal: true, status: s.status, reps: s.reps, dueAt: s.dueAt.toISOString() };
  });

  const room = Math.min(stats.newLeft, OFFLINE_DECK_MAX - out.length);
  if (room > 0) {
    const mine = await db().personalFlashcard.findMany({
      where: { enrollmentId: e, state: null, ...f.personal },
      orderBy: { createdAt: "asc" },
      take: room,
      select: { id: true, front: true, back: true, objective: { select: { key: true, title: true } } },
    });
    for (const m of mine) out.push({ ref: { kind: "personal", id: m.id }, front: m.front, back: m.back, objectiveKey: m.objective?.key ?? null, objectiveTitle: m.objective?.title ?? null, draft: false, personal: true, status: "new", reps: 0, dueAt: null });
    const left = room - mine.length;
    if (left > 0) {
      const started = new Set(study.domains.flatMap((d) => d.objectives).filter((o) => o.status !== "not_started").map((o) => o.id));
      const candidates = await db().packFlashcard.findMany({
        where: { packRowId: study.pack.id, retiredAt: null, ...f.pack, states: { none: { enrollmentId: e } } },
        orderBy: { sortOrder: "asc" },
        take: 500,
        select: { id: true, front: true, back: true, reviewStatus: true, objectives: { select: { objectiveId: true, objective: { select: { key: true, title: true } } }, take: 1 } },
      });
      const ordered = [...candidates.filter((c) => c.objectives.some((o) => started.has(o.objectiveId))), ...candidates.filter((c) => !c.objectives.some((o) => started.has(o.objectiveId)))];
      for (const c of ordered.slice(0, left)) {
        const o = c.objectives[0]?.objective;
        out.push({ ref: { kind: "pack", id: c.id }, front: c.front, back: c.back, objectiveKey: o?.key ?? null, objectiveTitle: o?.title ?? null, draft: c.reviewStatus !== "reviewed", personal: false, status: "new", reps: 0, dueAt: null });
      }
    }
  }
  return out;
}
