import { CloudOff } from "lucide-react";
import type { Metadata } from "next";
import { RetryButton } from "./retry-button";

export const metadata: Metadata = { title: "Offline" };

const SAVED = [
  { href: "/dashboard", label: "Home" },
  { href: "/learn", label: "Lessons" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/glossary", label: "Glossary" },
  { href: "/plan", label: "Study plan" },
];

/** Shown by the service worker when a page isn't saved on this device and there is no connection. */
export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-surface-2">
        <CloudOff aria-hidden className="size-7 text-text-2" />
      </span>
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">You&apos;re offline</h1>
        <p className="mt-2 text-[15px] text-text-2">
          This page isn&apos;t saved on this device. Pages you&apos;ve opened before, like these, still work, and flashcard ratings made offline sync when you
          reconnect.
        </p>
      </div>
      <nav aria-label="Saved pages" className="flex flex-wrap justify-center gap-2">
        {SAVED.map((s) => (
          // Plain links: each is a full page load the service worker can answer from its saved copies.
          <a key={s.href} href={s.href} className="rounded-full border px-4 py-2 text-[14px] hover:border-accent">
            {s.label}
          </a>
        ))}
      </nav>
      <RetryButton />
    </main>
  );
}
