"use client";
import type { OfflineCard } from "@/server/flashcards";

/**
 * What CertForge keeps on this device for offline study: the flashcards saved for offline review and the
 * ratings made while offline, waiting to sync. Everything lives under the "certforge:" prefix and is
 * removed on sign-out (clearOfflineData), together with the service worker's saved pages.
 */
const PREFIX = "certforge:";
const DECK = `${PREFIX}offline-deck`;
const QUEUE = `${PREFIX}offline-reviews`;

export interface SavedDeck {
  enrollmentId: string;
  scope: string | null;
  savedAt: string;
  cards: OfflineCard[];
}

export interface QueuedReview {
  ref: OfflineCard["ref"];
  rating: number;
  reps: number;
  reviewedAt: string;
}

export interface ReviewQueue {
  enrollmentId: string;
  reviews: QueuedReview[];
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or disabled: offline review just isn't available.
  }
}

export const loadDeck = () => read<SavedDeck>(DECK);
export const saveDeck = (deck: SavedDeck) => write(DECK, deck);
export const loadQueue = () => read<ReviewQueue>(QUEUE);

export function queueReview(enrollmentId: string, review: QueuedReview) {
  const q = loadQueue();
  const reviews = q && q.enrollmentId === enrollmentId ? q.reviews : [];
  write(QUEUE, { enrollmentId, reviews: [...reviews, review] });
}

export function clearQueue() {
  localStorage.removeItem(QUEUE);
}

/** Cards from the saved deck still to review offline: not rated yet in this offline session. */
export function remainingOfflineCards(deck: SavedDeck, queue: ReviewQueue | null): OfflineCard[] {
  const rated = new Set((queue?.enrollmentId === deck.enrollmentId ? queue.reviews : []).map((r) => `${r.ref.kind}:${r.ref.id}`));
  return deck.cards.filter((c) => !rated.has(`${c.ref.kind}:${c.ref.id}`));
}

/** Remove everything saved for offline use: on sign-out, so the next person on this device sees nothing. */
export async function clearOfflineData() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // ignore
  }
  try {
    if ("caches" in window) {
      for (const name of await caches.keys()) if (name.startsWith("certforge-pages")) await caches.delete(name);
    }
  } catch {
    // ignore
  }
}
