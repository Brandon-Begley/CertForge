/** Helpers for pack authors: compute the manifest.files map for a pack. */
import { sha256Hex } from "@certforge/core";
import type { PackFiles } from "./files";

export function computeFileHashes(files: PackFiles): Record<string, { sha256: string }> {
  const out: Record<string, { sha256: string }> = {};
  for (const path of [...files.keys()].sort()) {
    if (path === "manifest.json") continue;
    out[path] = { sha256: sha256Hex(files.get(path)!) };
  }
  return out;
}
