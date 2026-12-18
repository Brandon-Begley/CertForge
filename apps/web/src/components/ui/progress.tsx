import { cn } from "@/lib/utils";

/** Thin horizontal bar. Always pair with a visible numeric label for accessibility. */
export function ProgressBar({ value, max = 1, label, className, tone = "accent" }: { value: number; max?: number; label: string; className?: string; tone?: "accent" | "success" | "warning" | "muted" }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const bar = { accent: "bg-gradient-to-r from-brand to-[#8b5cf6]", success: "bg-success", warning: "bg-warning", muted: "bg-text-3" }[tone];
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-3", className)}>
      <div className={cn("h-full rounded-full", bar)} style={{ width: `${pct}%` }} />
    </div>
  );
}
