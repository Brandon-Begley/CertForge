import { cn } from "@/lib/utils";

/**
 * CertForge's own certification and vendor badges. These are deliberately NOT vendor logos: vendor logos are
 * trademarks we have no licence to ship, so each vendor gets a colour of ours and each certification a short
 * mark derived from its name ("Network+" -> "N+", "A+ Core 1" -> "A+" with "1").
 */

/** Gradient per vendor. Unknown vendors get a stable pick from the fallback list. */
const VENDOR_COLORS: Record<string, [string, string]> = {
  comptia: ["#2f6bff", "#6a3df5"],
  cisco: ["#0e9fb8", "#1466c2"],
  microsoft: ["#2a9d5c", "#1c6fb8"],
  "amazon web services": ["#e58a1f", "#c4492b"],
  aws: ["#e58a1f", "#c4492b"],
  isc2: ["#3a8f6a", "#1f5d73"],
  "google cloud": ["#3b82f6", "#16a34a"],
  linux: ["#d4a017", "#b5591a"],
};
const FALLBACK: [string, string][] = [
  ["#7c3aed", "#db2777"],
  ["#0891b2", "#4f46e5"],
  ["#ea580c", "#be123c"],
  ["#16a34a", "#0d9488"],
  ["#9333ea", "#2563eb"],
];

export function vendorColors(vendor: string): [string, string] {
  const key = vendor.trim().toLowerCase();
  const known = VENDOR_COLORS[key] ?? Object.entries(VENDOR_COLORS).find(([k]) => key.startsWith(k))?.[1];
  if (known) return known;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK[h % FALLBACK.length]!;
}

/** "CompTIA Network+" -> { main: "N+" }, "CompTIA A+ Core 1" -> { main: "A+", sub: "1" }. */
export function certMark(name: string, vendor: string): { main: string; sub?: string } {
  let rest = name.trim();
  if (vendor && rest.toLowerCase().startsWith(vendor.toLowerCase())) rest = rest.slice(vendor.length).trim();
  const words = rest.split(/\s+/).filter(Boolean);
  if (!words.length) return { main: initials(vendor) };
  const first = words[0]!;
  const main = first.endsWith("+") ? (first.length <= 3 ? first : `${first[0]}+`) : words.length > 1 ? words.slice(0, 2).map((w) => w[0]).join("") : first.slice(0, 2);
  const last = words[words.length - 1]!;
  const sub = words.length > 1 && /^\d+$/.test(last) ? last : undefined;
  return { main: main.toUpperCase().replace(/(.)\+$/, (_, c: string) => `${c}+`), sub };
}

function initials(s: string): string {
  const caps = s.match(/[A-Z0-9]/g);
  return (caps && caps.length >= 2 ? caps.slice(0, 2).join("") : s.slice(0, 2)).toUpperCase();
}

const SIZES = {
  xs: { box: "size-5 rounded-md", main: "text-[9px]", sub: "text-[7px]" },
  sm: { box: "size-9 rounded-xl", main: "text-[13px]", sub: "text-[9px]" },
  md: { box: "size-11 rounded-xl", main: "text-[16px]", sub: "text-[10px]" },
  lg: { box: "size-14 rounded-2xl", main: "text-[20px]", sub: "text-[11px]" },
  xl: { box: "size-28 rounded-3xl", main: "text-[44px]", sub: "text-[16px] right-2.5 bottom-2" },
} as const;

export function CertBadge({ name, vendor, size = "md", className }: { name: string; vendor: string; size?: keyof typeof SIZES; className?: string }) {
  const [a, b] = vendorColors(vendor);
  const { main, sub } = certMark(name, vendor);
  const s = SIZES[size];
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-flex shrink-0 items-center justify-center font-bold tracking-tight text-white shadow-sm ring-1 ring-white/15 ring-inset", s.box, className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <span className={cn("leading-none", s.main)}>{main}</span>
      {sub && size !== "xs" ? <span className={cn("absolute right-1 bottom-0.5 leading-none font-semibold text-white/85", s.sub)}>{sub}</span> : null}
    </span>
  );
}

/** Small vendor tile (initials) for vendor headings. */
export function VendorBadge({ vendor, className }: { vendor: string; className?: string }) {
  const [a, b] = vendorColors(vendor);
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-md text-[9px] font-bold text-white", className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      {initials(vendor)}
    </span>
  );
}
