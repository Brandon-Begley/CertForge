export * from "./files";
export * from "./validate";
export * from "./sanitize";
export * from "./plan";
export * from "./coverage";
export * from "./hash";
export * from "./grading";
export * from "./catalog";

import { readPackArchive, readPackDirectory, type PackLimits, DEFAULT_LIMITS, PackReadError } from "./files";
import { validatePack, type ValidationReport, type ValidateOptions } from "./validate";

/** Read + validate in one step; read errors become validation errors. */
export function loadPack(
  source: { dir: string } | { archive: Uint8Array },
  options: ValidateOptions & { limits?: PackLimits } = {},
): ValidationReport {
  try {
    const files = "dir" in source ? readPackDirectory(source.dir, options.limits ?? DEFAULT_LIMITS) : readPackArchive(source.archive, options.limits ?? DEFAULT_LIMITS);
    return validatePack(files, options);
  } catch (e) {
    if (e instanceof PackReadError) return { ok: false, errors: [{ file: "(archive)", message: e.message }], warnings: [] };
    throw e;
  }
}
export * from "./mock";
