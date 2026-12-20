import "server-only";
import { CatalogError, DEFAULT_CATALOG_URL, downloadArchive, fetchCatalogIndex, resolveCatalogUrl } from "@certforge/database";
import type { CatalogIndex } from "@certforge/schemas";
import { env } from "./env";

export { CatalogError, DEFAULT_CATALOG_URL, downloadArchive };

export function catalogUrl(): URL | null {
  return resolveCatalogUrl(env().CERTFORGE_CATALOG_URL);
}

export async function fetchCatalog(): Promise<{ url: URL; index: CatalogIndex } | null> {
  const url = catalogUrl();
  if (!url) return null;
  return { url, index: await fetchCatalogIndex(url) };
}
