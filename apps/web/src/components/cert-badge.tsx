import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { vendorShortName } from "@/lib/vendor-groups";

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

/**
 * The badge's mark. "CompTIA Network+" -> "N+", "CompTIA A+ Core 1" -> "A+" with "1", "Cisco CCNA" -> "CCNA",
 * "AWS Cloud Practitioner" -> "CP", and Microsoft-style exam codes "AZ-900" -> "AZ" with "900".
 */
export function certMark(name: string, vendor: string, code?: string): { main: string; sub?: string } {
  const coded = code?.trim().toUpperCase().match(/^([A-Z]{2,3})-(\d{3})$/);
  if (coded) return { main: coded[1]!, sub: coded[2] };
  let rest = name.trim();
  for (const prefix of [vendor, vendorShortName(vendor), "Certified"]) {
    if (prefix && rest.toLowerCase().startsWith(`${prefix.toLowerCase()} `)) rest = rest.slice(prefix.length).trim();
  }
  const words = rest.split(/[\s\u2013\u2014-]+/).filter(Boolean);
  if (!words.length) return { main: initials(vendor) };
  const first = words[0]!;
  const last = words[words.length - 1]!;
  const sub = words.length > 1 && /^\d+$/.test(last) ? last : undefined;
  if (first.endsWith("+")) return { main: (first.length <= 3 ? first : `${first[0]}+`).toUpperCase(), sub };
  if (/^[A-Z0-9]{2,4}$/.test(first)) return { main: first, sub };
  const caps = words.filter((w) => /^[A-Z]/.test(w)).slice(0, 3);
  const main = caps.length > 1 ? caps.map((w) => w[0]).join("") : first.slice(0, 2);
  return { main: main.toUpperCase(), sub };
}

function initials(s: string): string {
  if (/^[A-Z0-9]{2,4}$/.test(s)) return s;
  const caps = s.match(/[A-Z0-9]/g);
  return (caps && caps.length >= 2 ? caps.slice(0, 2).join("") : s.slice(0, 2)).toUpperCase();
}

const SIZES = {
  xs: { box: "size-5 rounded-md", main: "text-[9px]", long: "text-[6px]", sub: "text-[7px]" },
  sm: { box: "size-9 rounded-xl", main: "text-[13px]", long: "text-[9px]", sub: "text-[9px]" },
  md: { box: "size-11 rounded-xl", main: "text-[16px]", long: "text-[11px]", sub: "text-[10px]" },
  lg: { box: "size-14 rounded-2xl", main: "text-[20px]", long: "text-[14px]", sub: "text-[11px]" },
  xl: { box: "size-28 rounded-3xl", main: "text-[44px]", long: "text-[30px]", sub: "text-[16px] right-2.5 bottom-2" },
} as const;

export function CertBadge({ name, vendor, code, size = "md", className }: { name: string; vendor: string; code?: string; size?: keyof typeof SIZES; className?: string }) {
  const [a, b] = vendorColors(vendor);
  const { main, sub } = certMark(name, vendor, code);
  const s = SIZES[size];
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-flex shrink-0 items-center justify-center font-bold tracking-tight text-white shadow-sm ring-1 ring-white/15 ring-inset", s.box, className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <span className={cn("leading-none", main.length > 3 ? s.long : s.main, sub && "-translate-y-0.5")}>{main}</span>
      {sub && size !== "xs" ? <span className={cn("absolute right-1 bottom-0.5 leading-none font-semibold text-white/85", s.sub)}>{sub}</span> : null}
    </span>
  );
}

/** Large vendor banner: the vendor's colour, its name and what is installed for it. */
export function VendorBanner({ vendor, children, className }: { vendor: string; children?: ReactNode; className?: string }) {
  const [a, b] = vendorColors(vendor);
  return (
    <div className={cn("relative overflow-hidden rounded-3xl px-5 py-5 text-white shadow-sm ring-1 ring-white/10 ring-inset md:px-7 md:py-6", className)} style={{ backgroundImage: `linear-gradient(120deg, ${a}, ${b})` }}>
      <span aria-hidden="true" className="pointer-events-none absolute -top-6 -right-2 text-[120px] leading-none font-black tracking-tighter text-white/10 select-none md:text-[150px]">
        {initials(vendorShortName(vendor))}
      </span>
      <div className="relative">
        <h2 className="text-[26px] leading-tight font-semibold tracking-tight md:text-[32px]">{vendor}</h2>
        {children ? <div className="mt-1 text-sm text-white/85">{children}</div> : null}
      </div>
    </div>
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
      {initials(vendorShortName(vendor))}
    </span>
  );
}
