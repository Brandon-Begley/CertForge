import { cn } from "@/lib/utils";

/**
 * CertForge mark: a hand-drawn pen tick over a highlighter stroke, on a forest-green tile.
 * Fixed colours (not theme tokens) so the mark looks the same everywhere, including the favicon.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6 shrink-0", className)}>
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#24613a" />
      <path d="M5 16.6h14" stroke="#fbe38a" strokeWidth="3.2" strokeLinecap="round" opacity="0.95" />
      <path d="M6.6 11.4l3.4 3.3 7.6-8.2" fill="none" stroke="#fffdf8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-serif text-text", className)}>
      <BrandMark />
      <span className="font-semibold tracking-tight">
        Cert<span className="highlighter !px-0">Forge</span>
      </span>
    </span>
  );
}
