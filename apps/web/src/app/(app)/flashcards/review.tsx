"use client";
import { ArrowRight, CloudOff, Eye, Layers } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DeckStats, ServedCard } from "@/server/flashcards";
import { getNextCard, getOfflineDeck, rateCard, syncOfflineReviews } from "./actions";
import { clearQueue, loadDeck, loadQueue, queueReview, remainingOfflineCards, saveDeck } from "@/lib/offline-store";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

type Stats = Omit<DeckStats, "nextDueAt"> & { nextDueAt: string | null };

const RATINGS = [
  { value: 1, label: "Again", hint: "Didn't remember", key: "1", tone: "border-[#ff8a87]/60 hover:bg-danger-soft" },
  { value: 2, label: "Hard", hint: "Remembered with effort", key: "2", tone: "border-border-strong hover:bg-surface-2" },
  { value: 3, label: "Good", hint: "Remembered", key: "3", tone: "border-brand bg-brand text-white hover:bg-brand/90" },
  { value: 4, label: "Easy", hint: "Knew it instantly", key: "4", tone: "border-border-strong hover:bg-surface-2" },
] as const;

export function FlashcardReview({ objectives, scope, initialStats, timeZone }: { objectives: Array<{ key: string; title: string }>; scope: string | null; initialStats: Stats; timeZone: string }) {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>(initialStats);
  const [card, setCard] = useState<ServedCard | null>(null);
  const [phase, setPhase] = useState<"idle" | "loading" | "front" | "back" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState(0);
  const busy = useRef(false);
  const online = useOnline();
  const [offline, setOffline] = useState(false);
  const [offlineInfo, setOfflineInfo] = useState<{ saved: number; queued: number }>({ saved: 0, queued: 0 });
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);

  const refreshOfflineInfo = useCallback(() => {
    const deck = loadDeck();
    const queue = loadQueue();
    setOfflineInfo({ saved: deck ? remainingOfflineCards(deck, queue).length : 0, queued: queue?.reviews.length ?? 0 });
  }, []);

  /** Next card from the deck saved on this device. */
  const loadOffline = useCallback(() => {
    setOffline(true);
    const deck = loadDeck();
    const next = deck ? remainingOfflineCards(deck, loadQueue())[0] : undefined;
    refreshOfflineInfo();
    if (!next) {
      setCard(null);
      setPhase("done");
      return;
    }
    const { dueAt: _, ...rest } = next;
    setCard({ ...rest, intervals: {} });
    setPhase("front");
  }, [refreshOfflineInfo]);

  const load = useCallback(async () => {
    if (!navigator.onLine) return loadOffline();
    setPhase("loading");
    let r: Awaited<ReturnType<typeof getNextCard>>;
    try {
      r = await getNextCard(scope);
    } catch {
      return loadOffline(); // The server can't be reached.
    }
    setOffline(false);
    if ("error" in r) {
      setError(r.error);
      setPhase("idle");
      return;
    }
    setStats({ ...r.stats, nextDueAt: r.stats.nextDueAt ? new Date(r.stats.nextDueAt).toISOString() : null });
    setCard(r.card);
    setPhase(r.card ? "front" : "done");
  }, [scope]);

  const rate = useCallback(
    async (rating: number) => {
      if (!card || busy.current) return;
      busy.current = true;
      if (offline) {
        const deck = loadDeck();
        if (deck) queueReview(deck.enrollmentId, { ref: card.ref, rating, reps: card.reps, reviewedAt: new Date().toISOString() });
        busy.current = false;
        setReviewed((n) => n + 1);
        loadOffline();
        return;
      }
      let r: Awaited<ReturnType<typeof rateCard>>;
      try {
        r = await rateCard({ ref: card.ref, rating, reps: card.reps });
      } catch {
        busy.current = false;
        setError("Couldn't reach the server. Your rating wasn't saved; try again, or keep reviewing offline.");
        return;
      }
      busy.current = false;
      if ("error" in r) {
        setError(r.error);
        return;
      }
      setReviewed((n) => n + 1);
      await load();
    },
    [card, load, loadOffline, offline],
  );

  // Online: send ratings made offline, then save the upcoming cards on this device for next time.
  useEffect(() => {
    if (!online) {
      refreshOfflineInfo();
      return;
    }
    let cancelled = false;
    (async () => {
      const queue = loadQueue();
      if (queue?.reviews.length) {
        try {
          const r = await syncOfflineReviews(queue);
          if (cancelled) return;
          if ("error" in r) {
            if (r.wrongCertification) setSyncNote(`${queue.reviews.length} offline review${queue.reviews.length === 1 ? " is" : "s are"} waiting for the certification you were studying. Switch back to it to sync them.`);
          } else {
            clearQueue();
            // "Skipped" means the card was already rated since (an earlier sync that was interrupted, or another
            // device), so nothing is counted twice.
            setSyncNote(
              r.applied
                ? `Synced ${r.applied} review${r.applied === 1 ? "" : "s"} you made offline${r.skipped ? ` (${r.skipped} had already been counted)` : ""}.`
                : "Your offline reviews were already synced.",
            );
            router.refresh();
          }
        } catch {
          return;
        }
      }
      try {
        const deck = await getOfflineDeck(scope);
        if (cancelled || "error" in deck) return;
        const q = loadQueue();
        // Keep the saved deck that matches unsynced ratings; otherwise replace it.
        if (!q?.reviews.length || q.enrollmentId === deck.enrollmentId) saveDeck({ enrollmentId: deck.enrollmentId, scope, savedAt: new Date().toISOString(), cards: deck.cards });
        refreshOfflineInfo();
      } catch {
        // Offline after all; try again next time.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [online, scope, router, refreshOfflineInfo]);

  useEffect(() => {
    if (phase === "front") frontRef.current?.focus();
    if (phase === "back") backRef.current?.focus();
  }, [phase, card]);

  // Keyboard: Space or Enter shows the answer; 1–4 rate it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (phase === "front" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setPhase("back");
      } else if (phase === "back" && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void rate(Number(e.key));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, rate]);

  const remaining = stats.due + stats.newLeft;
  const nextDue = stats.nextDueAt ? new Intl.DateTimeFormat("en", { weekday: "short", hour: "numeric", minute: "2-digit", timeZone }).format(new Date(stats.nextDueAt)) : null;

  if (phase === "idle" || phase === "loading" || phase === "done") {
    return (
      <div className="cfx-card flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-col gap-2">
          <label htmlFor="deck-scope" className="text-[14px] font-medium">
            Cards from
          </label>
          <select
            id="deck-scope"
            value={scope ?? ""}
            onChange={(e) => router.push(e.target.value ? `/flashcards?objective=${encodeURIComponent(e.target.value)}` : "/flashcards")}
            className="h-12 rounded-xl border border-border-strong bg-surface-2 px-3 text-[15px] focus:border-accent focus:outline-none"
          >
            <option value="">All objectives</option>
            {objectives.map((o) => (
              <option key={o.key} value={o.key}>
                {o.key} {o.title}
              </option>
            ))}
          </select>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Due now", stats.due],
            ["New today", stats.newLeft],
            ["Reviewed today", stats.reviewedToday],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-surface-2 px-2 py-3">
              <dt className="text-[12px] text-text-2">{k}</dt>
              <dd className="text-[22px] font-semibold tabular">{v}</dd>
            </div>
          ))}
        </dl>
        {!online || offline ? (
          <div role="status" className="flex items-start gap-2 rounded-2xl border border-warning/30 bg-warning-soft px-4 py-3 text-[14px]">
            <CloudOff aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
            <span>
              You&apos;re offline. {offlineInfo.saved ? `${offlineInfo.saved} card${offlineInfo.saved === 1 ? " is" : "s are"} saved on this device for review.` : "No cards are saved on this device yet; open Flashcards while online to save some."}{" "}
              {offlineInfo.queued ? `${offlineInfo.queued} rating${offlineInfo.queued === 1 ? "" : "s"} will sync when you're back online.` : null}
            </span>
          </div>
        ) : null}
        {syncNote ? (
          <p role="status" className="text-[14px] text-success">
            {syncNote}
          </p>
        ) : null}
        {phase === "done" && (offline || !online) ? (
          <p role="status" className="text-[15px]">
            {reviewed ? `Done: ${reviewed} card${reviewed === 1 ? "" : "s"} reviewed offline. ` : ""}
            {offlineInfo.saved ? null : "That's every card saved on this device."}
          </p>
        ) : phase === "done" ? (
          <p role="status" className="text-[15px]">
            {reviewed ? `Done: ${reviewed} card${reviewed === 1 ? "" : "s"} reviewed. ` : ""}
            {stats.unseen > 0 && stats.newLeft === 0 ? `You've met today's ${stats.newPerDay} new cards. ` : ""}
            {nextDue ? `Next card due ${nextDue}.` : stats.total === 0 ? "There are no cards here yet." : "Nothing else is scheduled."}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-[14px] text-[#ff8a87]">
            {error}
          </p>
        ) : null}
        {!online || offline ? (
          <button type="button" onClick={loadOffline} disabled={offlineInfo.saved === 0} className="cfx-btn cfx-btn-primary self-start">
            {offlineInfo.saved ? `Review ${offlineInfo.saved} saved card${offlineInfo.saved === 1 ? "" : "s"}` : "No saved cards"}
            {offlineInfo.saved ? <ArrowRight /> : null}
          </button>
        ) : (
          <button type="button" onClick={load} disabled={phase === "loading" || remaining === 0} className="cfx-btn cfx-btn-primary self-start">
            {phase === "loading" ? "Getting cards…" : remaining ? `Review ${remaining} card${remaining === 1 ? "" : "s"}` : "All caught up"}
            {phase === "loading" || !remaining ? null : <ArrowRight />}
          </button>
        )}
        <p className="text-[13px] text-text-2">
          <Layers className="mr-1 inline size-4 align-[-3px]" aria-hidden="true" />
          {stats.total} cards, {stats.unseen} not studied yet. Up to {stats.newPerDay} new cards a day; change this in Settings.
        </p>
      </div>
    );
  }

  const c = card!;
  return (
    <section aria-label="Flashcard review" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-[13px] text-text-2">
        <span className="tabular">{offline ? `${offlineInfo.saved} saved` : `${remaining} left`}</span>
        {offline ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-warning">
            <CloudOff aria-hidden className="size-3.5" /> Offline
          </span>
        ) : null}
        {c.status === "new" ? <span className="rounded-full bg-accent/15 px-2.5 py-0.5 font-medium text-accent">New</span> : null}
        {c.personal ? <span className="rounded-full bg-surface-2 px-2.5 py-0.5">Your card</span> : null}
        {c.draft ? <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-warning">AI-drafted, not reviewed</span> : null}
        <button type="button" onClick={() => setPhase("done")} className="ml-auto min-h-11 rounded-full px-3 text-accent hover:bg-surface">
          Stop
        </button>
      </div>
      <div className="cfx-card flex min-h-[260px] flex-col gap-4 p-6 sm:p-8">
        {c.objectiveKey ? (
          <p className="text-[13px] text-text-2">
            {c.objectiveKey} {c.objectiveTitle}
          </p>
        ) : null}
        <div ref={frontRef} tabIndex={-1} className="text-[19px] leading-relaxed font-medium whitespace-pre-wrap outline-none sm:text-[21px]">
          {c.front}
        </div>
        {phase === "back" ? (
          <div ref={backRef} tabIndex={-1} className="border-t border-border pt-4 text-[16px] leading-relaxed whitespace-pre-wrap outline-none" aria-live="polite">
            {c.back}
          </div>
        ) : null}
      </div>
      {phase === "front" ? (
        <button type="button" onClick={() => setPhase("back")} className="cfx-btn cfx-btn-primary self-center">
          <Eye /> Show answer
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-center text-[14px] text-text-2">How well did you remember it?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RATINGS.map((r) => (
              <button key={r.value} type="button" onClick={() => rate(r.value)} className={cn("flex min-h-16 flex-col items-center justify-center rounded-2xl border px-2 py-2 transition-colors", r.tone)} aria-keyshortcuts={r.key}>
                <span className="text-[15px] font-semibold">{r.label}</span>
                <span className={cn("text-[12px] tabular", r.value === 3 ? "text-white" : "text-text-2")}>{c.intervals[r.value] ? `again in ${c.intervals[r.value]}` : r.hint}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="hidden text-center text-[12px] text-text-3 sm:block">Keyboard: Space shows the answer, 1–4 rate it.</p>
    </section>
  );
}
