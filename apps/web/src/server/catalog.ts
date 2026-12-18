import "server-only";
import { sha256Hex } from "@certforge/core";
import { DEFAULT_LIMITS } from "@certforge/certification-engine";
import { catalogIndexSchema, type CatalogEntry, type CatalogIndex } from "@certforge/schemas";
import { env } from "./env";

/** The project's own catalog, published from the CertForge repository. */
export const DEFAULT_CATALOG_URL = "https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/catalog/index.json";
const INDEX_MAX_BYTES = 1024 * 1024;
const TIMEOUT_MS = 15_000;

export class CatalogError extends Error {}

export function catalogUrl(): URL | null {
  const raw = env().CERTFORGE_CATALOG_URL?.trim() || DEFAULT_CATALOG_URL;
  if (raw.toLowerCase() === "off") return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new CatalogError("CERTFORGE_CATALOG_URL is not a valid URL.");
  }
  if (!isAllowed(url)) throw new CatalogError("The catalog must use HTTPS (plain HTTP is only allowed for loopback addresses).");
  return url;
}

function isAllowed(url: URL) {
  if (url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
}

/** Fetch with a timeout, no redirects (a redirect could leave the trusted origin) and a hard size cap. */
async function fetchCapped(url: URL, maxBytes: number): Promise<Uint8Array> {
  let res: Response;
  try {
    res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: "application/json, application/zip;q=0.9" }, cache: "no-store" });
  } catch (e) {
    throw new CatalogError(e instanceof Error && e.name === "TimeoutError" ? "The catalog did not respond in time." : "The catalog could not be reached.");
  }
  if (!res.ok) {
    throw new CatalogError(
      res.status === 404 ? "The catalog was not found (HTTP 404). If it is in a private GitHub repository, the server cannot read it." : `The catalog returned HTTP ${res.status}.`,
    );
  }
  const declared = Number(res.headers.get("content-length") ?? "0");
  if (declared > maxBytes) throw new CatalogError("The catalog response is too large.");
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new CatalogError("The catalog response is too large.");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

export async function fetchCatalog(): Promise<{ url: URL; index: CatalogIndex } | null> {
  const url = catalogUrl();
  if (!url) return null;
  const body = await fetchCapped(url, INDEX_MAX_BYTES);
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new CatalogError("The catalog is not valid JSON.");
  }
  const parsed = catalogIndexSchema.safeParse(json);
  if (!parsed.success) throw new CatalogError("The catalog does not match the expected format.");
  return { url, index: parsed.data };
}

/** Download an entry's archive: same origin as the catalog, within the size limit, matching its SHA-256. */
export async function downloadArchive(catalog: URL, entry: CatalogEntry): Promise<Uint8Array> {
  let url: URL;
  try {
    url = new URL(entry.archive.url, catalog);
  } catch {
    throw new CatalogError("The pack's download address is invalid.");
  }
  if (url.origin !== catalog.origin || !isAllowed(url)) throw new CatalogError("The pack's download address is not on the catalog's server.");
  if (entry.archive.bytes > DEFAULT_LIMITS.maxArchiveBytes) throw new CatalogError("The pack is larger than the 25 MB limit.");
  const bytes = await fetchCapped(url, Math.min(DEFAULT_LIMITS.maxArchiveBytes, entry.archive.bytes));
  if (sha256Hex(bytes) !== entry.archive.sha256) throw new CatalogError("The downloaded pack does not match the catalog's checksum, so it was not installed.");
  return bytes;
}
