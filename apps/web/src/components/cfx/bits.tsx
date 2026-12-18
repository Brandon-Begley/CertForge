import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({ title, action, children, className, id }: { title: string; action?: { href: string; label: string }; children: ReactNode; className?: string; id?: string }) {
  const headingId = `${id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-h`;
  return (
    <section aria-labelledby={headingId} className={cn("flex min-w-0 flex-col gap-3", className)} id={id}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="text-[18px] font-semibold tracking-tight lg:text-[20px]">
          {title}
        </h2>
        {action ? (
          <Link href={action.href} className="shrink-0 text-[14px] font-medium text-accent hover:text-accent-hover">
            {action.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("cfx-card p-5", className)}>{children}</div>;
}

/** Small rounded label. Tones carry meaning; brand/violet are neutral highlights. */
export function Pill({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "brand" | "violet" | "success" | "warning" | "danger"; className?: string }) {
  const tones = {
    neutral: "bg-surface-2 text-text-2",
    brand: "bg-[#16264d] text-[#a9c3ff]",
    violet: "bg-[#241a45] text-violet-text",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-[#ff8a87]",
  } as const;
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium", tones[tone], className)}>{children}</span>;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function greeting(tz: string, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(now));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export function formatDate(d: Date | string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  const date = typeof d === "string" ? new Date(`${d}T12:00:00Z`) : d;
  return date.toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function minutesLabel(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
