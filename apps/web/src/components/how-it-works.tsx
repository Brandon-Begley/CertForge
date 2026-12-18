"use client";
import { BookOpen, CheckCircle2, Clock, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "cf_hide_how_it_works";

const STEPS = [
  { icon: BookOpen, title: "Study an objective", body: <>Open <Link href="/learn" className="text-accent underline-offset-2 hover:underline">Study</Link>, pick an objective and work through its study material.</> },
  { icon: Clock, title: "Log your time", body: <>After a session, press <strong className="font-medium text-text">Log study time</strong>. It builds your streak and weekly totals.</> },
  { icon: CheckCircle2, title: "Mark it done", body: <>When an objective feels solid, mark it complete. Your progress by domain fills in as you go.</> },
];

/** A three-step "how to use this" strip on Today. Dismissible; the choice is kept on this device. */
export function HowItWorks() {
  const [hidden, setHidden] = useState(true);
  useEffect(() => setHidden(localStorage.getItem(KEY) === "1"), []);
  if (hidden) return null;
  return (
    <section aria-labelledby="how-title" className="mb-6 rounded-xl border border-dashed border-border-strong/60 bg-surface px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="how-title" className="font-serif text-base font-semibold">
          How CertForge works
        </h2>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem(KEY, "1");
            setHidden(true);
          }}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-text-3 hover:bg-surface-2 hover:text-text"
        >
          <X className="size-3.5" aria-hidden /> Got it
        </button>
      </div>
      <ol className="mt-3 grid gap-4 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-highlight font-serif text-sm font-semibold">
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <s.icon className="size-4 text-accent" aria-hidden /> {s.title}
              </span>
              <span className="mt-0.5 block text-sm text-text-2">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
