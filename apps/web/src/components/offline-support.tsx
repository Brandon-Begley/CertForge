"use client";
import { CloudOff } from "lucide-react";
import { useEffect } from "react";
import { useOnline } from "@/lib/use-online";

/**
 * Registers the service worker (offline pages and push notifications) and shows a bar while offline.
 * Mounted in the signed-in app only.
 */
export function OfflineSupport() {
  const online = useOnline();
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Not available (e.g. plain HTTP on a non-local address): the app works online as before.
    });
  }, []);
  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-[13px] text-text">
      <CloudOff aria-hidden className="size-4 text-warning" />
      You&apos;re offline. Saved pages and flashcards still work; anything else needs a connection.
    </div>
  );
}

/** Deletes everything saved on this device for offline use (pages, flashcard deck, queued ratings). */
export function ClearOfflineData() {
  useEffect(() => {
    void import("@/lib/offline-store").then((m) => m.clearOfflineData());
    navigator.serviceWorker?.controller?.postMessage("clear-offline");
  }, []);
  return null;
}
