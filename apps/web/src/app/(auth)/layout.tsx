import { BookOpen, ChartNoAxesColumn, ListChecks } from "lucide-react";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";
import { NetworkArt } from "@/components/cfx/art";

const POINTS = [
  { icon: BookOpen, text: "Lessons and hand-picked videos for every exam objective" },
  { icon: ListChecks, text: "Practice questions with an explanation for every answer" },
  { icon: ChartNoAxesColumn, text: "An honest readiness estimate built from your own answers" },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="cfx-glow grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Brand panel (desktop) */}
      <div className="hidden p-6 lg:flex">
        <div className="cfx-feature flex w-full flex-col justify-between gap-10 rounded-3xl p-10 xl:p-14">
          <Wordmark className="text-2xl text-white" />
          <div className="flex flex-col gap-8">
            <NetworkArt className="w-full max-w-[420px]" />
            <div className="flex max-w-lg flex-col gap-5">
              <h2 className="text-[32px] leading-tight font-semibold tracking-tight text-white">Prepare for your next IT certification.</h2>
              <ul className="flex flex-col gap-3">
                {POINTS.map((p) => (
                  <li key={p.text} className="flex items-center gap-3 text-[16px] text-white">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                      <p.icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    {p.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-[13px] text-white">Self-hosted and open source. Not affiliated with any certification vendor.</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <div className="flex flex-col items-center gap-2 text-center lg:hidden">
            <Wordmark className="text-2xl" />
            <p className="text-sm text-text-2">Prepare for your next IT certification.</p>
          </div>
          <div className="[&>section]:rounded-3xl [&>section]:border-border [&>section]:shadow-2xl">{children}</div>
          <p className="text-center text-xs text-text-3 lg:hidden">CertForge is an independent open-source project, not affiliated with any certification vendor.</p>
        </div>
      </div>
    </main>
  );
}
