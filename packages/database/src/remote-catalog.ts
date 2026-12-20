import { DEFAULT_LIMITS, loadPack, type Issue } from "@certforge/certification-engine";
import { compareSemver, sha256Hex } from "@certforge/core";
import { catalogIndexSchema, type CatalogEntry, type CatalogIndex } from "@certforge/schemas";
import type { Db } from "./client";
import { installPack, type InstallResult } from "./packs";

/**
 * Remote pack catalog: an index.json plus archives on the same server (built by `pnpm packs:catalog`).
 * Used by the admin "Add a certification" page and by the worker's optional daily check. Nothing about
 * the server or its users is sent: it is a plain GET of the index and, when installing, of one archive.
 */

/** The project's own catalog, published from the CertForge repository. */
export const DEFAULT_CATALOG_URL = "https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/catalog/index.json";
const INDEX_MAX_BYTES = 1024 * 1024;
const TIMEOUT_MS = 15_000;

export class CatalogError extends Error {}

/** The catalog URL from CERTFORGE_CATALOG_URL ("" = the project's catalog, "off" = none). */
export function resolveCatalogUrl(raw: string | undefined): URL | null {
  const value = raw?.trim() || DEFAULT_CATALOG_URL;
  if (value.toLowerCase() === "off") return null;
  let url: URL;
  try {
    url = new URL(value);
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

export async function fetchCatalogIndex(url: URL): Promise<CatalogIndex> {
  const body = await fetchCapped(url, INDEX_MAX_BYTES);
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new CatalogError("The catalog is not valid JSON.");
  }
  const parsed = catalogIndexSchema.safeParse(json);
  if (!parsed.success) throw new CatalogError("The catalog does not match the expected format.");
  return parsed.data;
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

export type CatalogInstallOutcome =
  | { ok: true; result: InstallResult; name: string; version: string }
  | { ok: false; reason: "invalid"; errors: Issue[] }
  | { ok: false; reason: "mismatch" };

/** Download, verify, validate and install one catalog entry (exactly like an admin upload). */
export async function installFromCatalog(db: Db, catalog: URL, entry: CatalogEntry): Promise<CatalogInstallOutcome> {
  const archive = await downloadArchive(catalog, entry);
  const report = loadPack({ archive });
  if (!report.ok || !report.pack) return { ok: false, reason: "invalid", errors: report.errors };
  const m = report.pack.manifest;
  if (m.id !== entry.id || m.exam.code !== entry.examCode || m.version !== entry.version) return { ok: false, reason: "mismatch" };
  const result = await installPack(db, report.pack, "registry", report.warnings);
  return { ok: true, result, name: m.name, version: m.version };
}

export interface CatalogComparison {
  /** Installed packs with a newer version in the catalog. */
  updates: Array<{ id: string; examCode: string; name: string; installed: string; available: string }>;
  /** Catalog packs not installed on this server. */
  newPacks: Array<{ id: string; examCode: string; name: string; version: string }>;
}

export async function compareWithInstalled(db: Db, index: CatalogIndex): Promise<CatalogComparison> {
  const installed = await db.certificationPack.findMany({ select: { packId: true, examCode: true, version: true } });
  const byKey = new Map(installed.map((p) => [`${p.packId}|${p.examCode}`, p.version]));
  const out: CatalogComparison = { updates: [], newPacks: [] };
  for (const e of index.packs) {
    const current = byKey.get(`${e.id}|${e.examCode}`);
    if (!current) out.newPacks.push({ id: e.id, examCode: e.examCode, name: e.name, version: e.version });
    else if (compareSemver(e.version, current) > 0) out.updates.push({ id: e.id, examCode: e.examCode, name: e.name, installed: current, available: e.version });
  }
  return out;
}
