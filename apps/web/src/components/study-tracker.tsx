"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { studyHeartbeat } from "@/app/(app)/study-actions";
import { cn } from "@/lib/utils";

/** Seconds without any input after which the learner counts as away. Reading can be quiet, so be generous. */
const IDLE_AFTER = 5 * 60;
const TICK = 5;

/**
 * Counts active study time on this page and reports it to the server one minute at a time.
 * A minute only counts while the tab is visible and the learner has scrolled, typed, clicked or touched
 * within the last five minutes. Leftover seconds under a minute are dropped (time rounds down).
 */
export function StudyTracker({
  kind,
  objectiveKey,
  enabled,
  initialMinutes,
  className,
}: {
  kind: "reading" | "practice" | "flashcards" | "lab";
  objectiveKey: string | null;
  enabled: boolean;
  initialMinutes: number;
  className?: string;
}) {
  const [minutes, setMinutes] = useState(initialMinutes);
  const [active, setActive] = useState(true);
  const lastInput = useRef(Date.now());
  const seconds = useRef(0);
  const sending = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    const mark = () => {
      lastInput.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "scroll", "wheel", "touchstart", "pointermove"] as const;
    for (const e of events) window.addEventListener(e, mark, { passive: true, capture: true });
    const timer = window.setInterval(() => {
      const isActive = document.visibilityState === "visible" && (Date.now() - lastInput.current) / 1000 < IDLE_AFTER;
      setActive(isActive);
      if (!isActive) return;
      seconds.current += TICK;
      if (seconds.current < 60 || sending.current) return;
      seconds.current -= 60;
      sending.current = true;
      studyHeartbeat({ kind, objectiveKey })
        .then((r) => setMinutes(r.minutesToday))
        .catch(() => {
          // Offline or signed out: this minute is lost; keep counting the next ones.
        })
        .finally(() => {
          sending.current = false;
        });
    }, TICK * 1000);
    return () => {
      window.clearInterval(timer);
      for (const e of events) window.removeEventListener(e, mark, { capture: true });
    };
  }, [enabled, kind, objectiveKey]);

  if (!enabled) {
    return (
      <Link href="/settings#study-preferences" className={cn("inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-text-3 hover:text-text", className)}>
        Automatic tracking is off
      </Link>
    );
  }
  return (
    <span
      className={cn("inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-text-2", className)}
      title="CertForge counts the minutes you spend actively on lessons and practice. Turn this off in Settings."
      role="status"
    >
      <span aria-hidden className={cn("size-2 rounded-full", active ? "bg-success" : "bg-text-3")} />
      {active ? "Tracking study time" : "Paused while you're away"}
      <span className="tabular text-text">· {minutes} min today</span>
    </span>
  );
}
