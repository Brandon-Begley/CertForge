/**
 * Reading certification packs from a directory or a .zip archive into memory, safely.
 *
 * Packs are never extracted to disk. Archives are inflated in memory with streaming byte counting,
 * so a lying header cannot cause unbounded decompression (zip bombs).
 */
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { Unzip, UnzipInflate, UnzipPassThrough } from "fflate";

export interface PackLimits {
  maxArchiveBytes: number;
  maxTotalBytes: number;
  maxFileBytes: number;
  maxFiles: number;
}

export const DEFAULT_LIMITS: PackLimits = {
  maxArchiveBytes: 25 * 1024 * 1024,
  maxTotalBytes: 100 * 1024 * 1024,
  maxFileBytes: 10 * 1024 * 1024,
  maxFiles: 2000,
};

/** Extensions allowed inside a pack. SVG and HTML are deliberately excluded (script-capable). */
export const ALLOWED_EXTENSIONS = new Set([".json", ".md", ".txt", ".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const EXTENSIONLESS_ALLOWED = new Set(["LICENSE", "NOTICE", "README"]);

/** Entries we silently ignore (OS/archiver junk), never content. */
const IGNORED = [/^__MACOSX\//, /(^|\/)\.DS_Store$/, /(^|\/)Thumbs\.db$/];

export class PackReadError extends Error {
  constructor(
    message: string,
    readonly code: "too_large" | "too_many_files" | "unsafe_path" | "file_type" | "duplicate" | "corrupt" | "not_found",
  ) {
    super(message);
  }
}

/** In-memory file set: normalized relative path (forward slashes) → bytes. */
export type PackFiles = Map<string, Uint8Array>;

/** Returns an error message if the path is unsafe, otherwise null. */
export function checkPath(path: string): string | null {
  if (path.length === 0 || path.length > 200) return "path length";
  if (path.includes("\\")) return "backslash in path";
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path)) return "absolute path";
  if (path.includes("\0")) return "NUL byte in path";
  const segments = path.split("/");
  if (segments.some((s) => s === ".." || s === "." || s === "")) return "path traversal or empty segment";
  if (segments.some((s) => s.startsWith("."))) return "hidden file";
  if (!/^[A-Za-z0-9._\/-]+$/.test(path)) return "characters outside [A-Za-z0-9._/-]";
  const base = segments[segments.length - 1]!;
  const dot = base.lastIndexOf(".");
  const ext = dot > 0 ? base.slice(dot).toLowerCase() : "";
  if (ext === "" ? !EXTENSIONLESS_ALLOWED.has(base) : !ALLOWED_EXTENSIONS.has(ext)) return `file type not allowed (${base})`;
  return null;
}

function addFile(files: PackFiles, path: string, data: Uint8Array, limits: PackLimits, totals: { bytes: number }) {
  const problem = checkPath(path);
  if (problem) throw new PackReadError(`Unsafe or disallowed file "${path}": ${problem}`, problem.startsWith("file type") ? "file_type" : "unsafe_path");
  const lower = path.toLowerCase();
  for (const existing of files.keys()) {
    if (existing.toLowerCase() === lower) throw new PackReadError(`Duplicate file "${path}"`, "duplicate");
  }
  if (data.byteLength > limits.maxFileBytes) throw new PackReadError(`File "${path}" exceeds ${limits.maxFileBytes} bytes`, "too_large");
  totals.bytes += data.byteLength;
  if (totals.bytes > limits.maxTotalBytes) throw new PackReadError(`Pack exceeds ${limits.maxTotalBytes} bytes uncompressed`, "too_large");
  if (files.size + 1 > limits.maxFiles) throw new PackReadError(`Pack has more than ${limits.maxFiles} files`, "too_many_files");
  files.set(path, data);
}

/** Read a pack directory. Symlinks are rejected so a pack cannot point outside itself. */
export function readPackDirectory(dir: string, limits: PackLimits = DEFAULT_LIMITS): PackFiles {
  const files: PackFiles = new Map();
  const totals = { bytes: 0 };
  const walk = (current: string) => {
    for (const name of readdirSync(current)) {
      const full = join(current, name);
      const rel = relative(dir, full).split(sep).join("/");
      if (IGNORED.some((re) => re.test(rel))) continue;
      const st = lstatSync(full);
      if (st.isSymbolicLink()) throw new PackReadError(`Symbolic links are not allowed: ${rel}`, "unsafe_path");
      if (st.isDirectory()) walk(full);
      else if (st.isFile()) {
        if (st.size > limits.maxFileBytes) throw new PackReadError(`File "${rel}" exceeds ${limits.maxFileBytes} bytes`, "too_large");
        addFile(files, rel, readFileSync(full), limits, totals);
      } else throw new PackReadError(`Unsupported file type: ${rel}`, "unsafe_path");
    }
  };
  walk(dir);
  return files;
}

/**
 * Read a .zip archive. If every entry sits under one top-level folder that contains manifest.json,
 * that folder is stripped (GitHub "Download ZIP" layout).
 */
export function readPackArchive(archive: Uint8Array, limits: PackLimits = DEFAULT_LIMITS): PackFiles {
  if (archive.byteLength > limits.maxArchiveBytes) {
    throw new PackReadError(`Archive exceeds ${limits.maxArchiveBytes} bytes`, "too_large");
  }
  const raw = new Map<string, Uint8Array>();
  let total = 0;
  let entries = 0;
  let failure: PackReadError | null = null;

  const unzip = new Unzip((file) => {
    if (failure) return;
    entries++;
    if (entries > limits.maxFiles * 2) {
      failure = new PackReadError(`Archive has too many entries`, "too_many_files");
      return;
    }
    if (file.name.endsWith("/")) return; // directory entry
    const chunks: Uint8Array[] = [];
    let size = 0;
    file.ondata = (error, chunk, final) => {
      if (failure) return;
      if (error) {
        failure = new PackReadError(`Corrupt archive entry "${file.name}"`, "corrupt");
        file.terminate();
        return;
      }
      size += chunk.byteLength;
      total += chunk.byteLength;
      if (size > limits.maxFileBytes || total > limits.maxTotalBytes) {
        failure = new PackReadError(`Archive entry "${file.name}" expands beyond the size limit`, "too_large");
        file.terminate();
        return;
      }
      chunks.push(chunk);
      if (final) {
        const out = new Uint8Array(size);
        let offset = 0;
        for (const c of chunks) {
          out.set(c, offset);
          offset += c.byteLength;
        }
        if (raw.has(file.name)) failure = new PackReadError(`Duplicate archive entry "${file.name}"`, "duplicate");
        raw.set(file.name, out);
      }
    };
    try {
      file.start();
    } catch {
      failure = new PackReadError(`Unsupported compression in "${file.name}"`, "corrupt");
    }
  });
  unzip.register(UnzipInflate);
  unzip.register(UnzipPassThrough);
  try {
    unzip.push(archive, true);
  } catch (e) {
    if (failure) throw failure;
    throw new PackReadError(`Not a valid zip archive: ${(e as Error).message}`, "corrupt");
  }
  if (failure) throw failure;

  // Strip a single top-level folder if that is where manifest.json lives.
  const names = [...raw.keys()].filter((n) => !IGNORED.some((re) => re.test(n)));
  let prefix = "";
  if (!names.includes("manifest.json")) {
    const tops = new Set(names.map((n) => n.split("/")[0]));
    const only = [...tops][0];
    if (tops.size === 1 && only && names.includes(`${only}/manifest.json`)) prefix = `${only}/`;
  }

  const files: PackFiles = new Map();
  const totals = { bytes: 0 };
  for (const name of names) {
    const rel = prefix && name.startsWith(prefix) ? name.slice(prefix.length) : name;
    addFile(files, rel, raw.get(name)!, limits, totals);
  }
  return files;
}
