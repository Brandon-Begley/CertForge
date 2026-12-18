import { cn } from "@/lib/utils";

/**
 * CertForge mark: a check on a blue-to-violet badge. A CSS gradient (not an SVG gradient id), so
 * several copies on one page, some hidden, all render.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex size-7 shrink-0 rounded-[28%]", className)} style={{ background: "linear-gradient(135deg, #3478ff, #713ae8)" }}>
      <svg viewBox="0 0 32 32" width="100%" height="100%">
        <path d="M9 16.5 L14 21.5 L23.5 11" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-text", className)}>
      <BrandMark className="size-[1.4em]" />
      <span className="font-semibold tracking-tight">CertForge</span>
    </span>
  );
}
