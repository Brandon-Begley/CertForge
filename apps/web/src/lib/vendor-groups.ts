/**
 * Groups exams by vendor, then by certification ("CompTIA" → "CompTIA A+" → Core 1, Core 2), so the
 * certification lists read like a shelf instead of one long alphabetical list.
 */

/** Vendors we ship packs for come first, in this order; any other vendor follows alphabetically. */
const VENDOR_ORDER = ["comptia", "cisco", "microsoft", "amazon web services"];

/** Short display names for vendors whose full name is long. */
const SHORT_NAMES: Record<string, string> = { "amazon web services": "AWS" };

export function vendorShortName(vendor: string): string {
  return SHORT_NAMES[vendor.trim().toLowerCase()] ?? vendor;
}

export interface CertGroup<T> {
  /** Certification name, e.g. "CompTIA A+". */
  name: string;
  exams: T[];
}

export interface VendorGroup<T> {
  vendor: string;
  /** Anchor id, e.g. "vendor-comptia". */
  slug: string;
  certifications: CertGroup<T>[];
  examCount: number;
}

function vendorRank(vendor: string): number {
  const i = VENDOR_ORDER.indexOf(vendor.trim().toLowerCase());
  return i === -1 ? VENDOR_ORDER.length : i;
}

export function groupByVendor<T>(items: T[], vendorOf: (t: T) => string, certificationOf: (t: T) => string): VendorGroup<T>[] {
  const vendors = new Map<string, Map<string, T[]>>();
  for (const item of items) {
    const v = vendorOf(item);
    const c = certificationOf(item) || v;
    const certs = vendors.get(v) ?? new Map<string, T[]>();
    certs.set(c, [...(certs.get(c) ?? []), item]);
    vendors.set(v, certs);
  }
  return [...vendors.entries()]
    .sort(([a], [b]) => vendorRank(a) - vendorRank(b) || a.localeCompare(b))
    .map(([vendor, certs]) => ({
      vendor,
      slug: `vendor-${vendor.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      certifications: [...certs.entries()].map(([name, exams]) => ({ name, exams })),
      examCount: [...certs.values()].reduce((n, e) => n + e.length, 0),
    }));
}

/**
 * The part of an exam's name that tells it apart within its certification: "CompTIA A+ Core 1" in
 * "CompTIA A+" → "Core 1". Empty when the exam is the whole certification.
 */
export function examLabel(examName: string, certificationName: string): string {
  return examName.toLowerCase().startsWith(certificationName.toLowerCase()) ? examName.slice(certificationName.length).trim().replace(/^[-–:]\s*/, "") : examName === certificationName ? "" : examName;
}

const LEVELS = ["fundamentals", "foundational", "entry", "core", "associate", "professional", "specialty", "expert"];

/** Sort key for a certification level: entry-level first; unknown levels last. */
export function levelRank(level: string | null | undefined): number {
  const i = LEVELS.indexOf((level ?? "").trim().toLowerCase());
  return i === -1 ? LEVELS.length : i;
}
