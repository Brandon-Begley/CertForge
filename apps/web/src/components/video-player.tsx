"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { videoProgress } from "@/app/(app)/study-actions";

const YT_ORIGIN = "https://www.youtube-nocookie.com";
const SEGMENT = 10;

type Status = "idle" | "loading" | "playing" | "paused" | "ended" | "unavailable";

/**
 * Plays a YouTube video in place and measures it. Nothing loads from YouTube until the learner presses play.
 * The player is driven over YouTube's postMessage interface, so no YouTube script runs inside this page.
 * Only time the video is actually playing in a visible tab counts: one study minute per 60 seconds of
 * playback, and a record of which 10-second stretches have played (80% of them = watched).
 */
export function VideoPlayer({
  resourceId,
  youtubeId,
  title,
  initialPercent,
  onMinutes,
}: {
  resourceId: string;
  youtubeId: string;
  title: string;
  initialPercent: number;
  onMinutes?: (minutesToday: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [percent, setPercent] = useState(initialPercent);
  const [done, setDone] = useState(initialPercent >= 80);
  const frame = useRef<HTMLIFrameElement>(null);
  const state = useRef({ playerState: -1, time: 0, timeAt: 0, rate: 1, duration: 0, played: 0, heard: false });
  const pending = useRef(new Set<number>());
  const sending = useRef(false);

  const flush = useCallback(
    (minute: boolean) => {
      const s = state.current;
      if (!s.duration || sending.current) return;
      if (!minute && pending.current.size === 0) return;
      const segments = [...pending.current];
      pending.current.clear();
      sending.current = true;
      videoProgress({ resourceId, durationSeconds: Math.round(s.duration), segments, minute })
        .then((r) => {
          if (!r) return;
          setPercent(r.watchedPercent);
          if (r.done) setDone(true);
          onMinutes?.(r.minutesToday);
        })
        .catch(() => {
          for (const x of segments) pending.current.add(x);
        })
        .finally(() => {
          sending.current = false;
        });
    },
    [resourceId, onMinutes],
  );

  useEffect(() => {
    if (!open) return;
    const post = (msg: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(msg), YT_ORIGIN);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT_ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      let msg: { event?: string; info?: unknown };
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      const s = state.current;
      s.heard = true;
      if (msg.event === "onError") setStatus("unavailable");
      const info = (msg.event === "onStateChange" ? { playerState: msg.info } : msg.info) as Record<string, unknown> | null;
      if (!info || typeof info !== "object") return;
      if (typeof info.duration === "number" && info.duration > 0) s.duration = info.duration;
      if (typeof info.playbackRate === "number") s.rate = info.playbackRate;
      if (typeof info.currentTime === "number") {
        s.time = info.currentTime;
        s.timeAt = Date.now();
      }
      if (typeof info.playerState === "number" && info.playerState !== s.playerState) {
        s.playerState = info.playerState;
        s.timeAt = Date.now();
        if (s.playerState === 1) setStatus("playing");
        else if (s.playerState === 2) setStatus("paused");
        else if (s.playerState === 0) setStatus("ended");
        if (s.playerState === 0 || s.playerState === 2) flush(false);
      }
    };
    window.addEventListener("message", onMessage);
    // Ask the player to start sending events; repeat until it answers (it ignores messages before it loads).
    const hello = window.setInterval(() => {
      if (state.current.heard) return window.clearInterval(hello);
      post({ event: "listening", id: resourceId, channel: "widget" });
    }, 400);
    const tick = window.setInterval(() => {
      const s = state.current;
      if (s.playerState !== 1 || document.visibilityState !== "visible") return;
      const now = s.time + ((Date.now() - s.timeAt) / 1000) * s.rate;
      pending.current.add(Math.floor(now / SEGMENT));
      s.played += 1;
      if (s.played >= 60) {
        s.played -= 60;
        flush(true);
      }
    }, 1000);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(hello);
      window.clearInterval(tick);
      flush(false);
    };
  }, [open, resourceId, flush]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setStatus("loading");
        }}
        className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[13px] font-medium text-accent-text hover:opacity-90"
      >
        <Play className="size-3.5" aria-hidden /> Watch here
        {percent > 0 && !done ? <span className="opacity-80">· {percent}% watched</span> : null}
      </button>
    );
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <div className="mt-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          ref={frame}
          src={`${YT_ORIGIN}/embed/${youtubeId}?enablejsapi=1&autoplay=1&rel=0&playsinline=1&origin=${encodeURIComponent(origin)}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      </div>
      <p className="mt-1.5 text-xs text-text-3" role="status">
        {status === "unavailable"
          ? "This video can't play here. Use the link to watch it on the provider's site."
          : done
            ? `Watched (${percent}% played in the app).`
            : `${percent}% played${status === "playing" ? " · counting study time" : status === "paused" ? " · paused, not counting" : ""}. Counts as watched at 80%.`}
      </p>
    </div>
  );
}
