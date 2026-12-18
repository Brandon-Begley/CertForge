import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  info: { cls: "border-accent/25 bg-accent-soft text-text", Icon: Info, icon: "text-accent" },
  success: { cls: "border-success/30 bg-success-soft text-text", Icon: CheckCircle2, icon: "text-success" },
  warning: { cls: "border-warning/30 bg-warning-soft text-text", Icon: AlertTriangle, icon: "text-warning" },
  danger: { cls: "border-danger/30 bg-danger-soft text-text", Icon: XCircle, icon: "text-danger" },
} as const;

export function Notice({ tone = "info", title, children, className }: { tone?: keyof typeof tones; title?: ReactNode; children?: ReactNode; className?: string }) {
  const t = tones[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-xl border px-4 py-3 text-sm", t.cls, className)}>
      <t.Icon className={cn("mt-0.5 size-4 shrink-0", t.icon)} aria-hidden />
      <div className="min-w-0">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className={cn(title ? "mt-0.5 text-text-2" : "")}>{children}</div> : null}
      </div>
    </div>
  );
}
