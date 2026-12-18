import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The basic content container: 1px border, 12px radius, roomy padding. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-xl border bg-surface shadow-[0_1px_2px_rgb(60_45_20/0.05)]", className)} {...props} />;
}

export function PanelHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex items-start justify-between gap-3 border-b px-5 py-3.5", className)}>
      <div className="min-w-0">
        <h2 className="font-serif text-base font-semibold text-text">{title}</h2>
        {description ? <p className="mt-0.5 text-xs text-text-3">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
    </header>
  );
}

export function PanelBody({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-5 py-4", className)} {...props} />;
}

export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-text">{title}</h1>
        {description ? <p className="mt-0.5 text-sm text-text-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({ title, children, action, className }: { title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start gap-1.5 py-2", className)}>
      <p className="text-sm font-medium text-text">{title}</p>
      {children ? <div className="text-sm text-text-2">{children}</div> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function Stat({ label, value, sub, className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-xs text-text-3">{label}</p>
      <p className="tabular mt-0.5 font-serif text-2xl font-semibold leading-tight text-text">{value}</p>
      {sub ? <p className="mt-0.5 truncate text-xs text-text-2">{sub}</p> : null}
    </div>
  );
}
