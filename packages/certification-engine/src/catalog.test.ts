import { catalogIndexSchema } from "@certforge/schemas";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { catalogEntry, packArchive } from "./catalog";
import { readPackDirectory } from "./files";
import { loadPack } from "./index";

const FIXTURE = resolve(import.meta.dirname, "../../../tests/fixtures/packs/example-cert/EX-100");

describe("catalog archives", () => {
  it("are deterministic and round-trip through validation", () => {
    const files = readPackDirectory(FIXTURE);
    const a = packArchive(files);
    const b = packArchive(new Map([...files].reverse()));
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const report = loadPack({ archive: a });
    expect(report.ok).toBe(true);
    const entry = catalogEntry(report.pack!, a, "packs/example.zip");
    expect(entry).toMatchObject({ id: "example-cert", examCode: "EX-100", archive: { bytes: a.byteLength } });
    expect(entry.archive.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(catalogIndexSchema.parse({ formatVersion: 1, name: "Test", updatedAt: "2026-12-18", packs: [entry] }).packs).toHaveLength(1);
  });
});
