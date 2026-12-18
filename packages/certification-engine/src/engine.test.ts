import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { zipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import {
  checkPath,
  computeFileHashes,
  coverageReport,
  findUnsafeMarkdown,
  loadPack,
  planInstall,
  readPackArchive,
  readPackDirectory,
  renderMarkdown,
  validatePack,
  type PackFiles,
} from "./index";

const FIXTURE = resolve(__dirname, "../../../tests/fixtures/packs/example-cert/EX-100");
const enc = new TextEncoder();
const dec = new TextDecoder();

function fixtureFiles(): PackFiles {
  return readPackDirectory(FIXTURE);
}

/** Apply a change to a JSON file and re-sign the manifest hashes so only the intended problem remains. */
function mutate(files: PackFiles, file: string, fn: (json: any) => void, rehash = true): PackFiles {
  const copy: PackFiles = new Map(files);
  const json = JSON.parse(dec.decode(copy.get(file)!));
  fn(json);
  copy.set(file, enc.encode(JSON.stringify(json)));
  if (rehash && file !== "manifest.json") resign(copy);
  return copy;
}

function resign(files: PackFiles) {
  const manifest = JSON.parse(dec.decode(files.get("manifest.json")!));
  manifest.files = computeFileHashes(files);
  files.set("manifest.json", enc.encode(JSON.stringify(manifest)));
}

function toZip(files: PackFiles, prefix = ""): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  for (const [p, b] of files) entries[prefix + p] = b;
  return zipSync(entries);
}

describe("valid pack", () => {
  it("validates the synthetic example certification", () => {
    const report = validatePack(fixtureFiles());
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.pack?.manifest.exam.code).toBe("EX-100");
    expect(report.pack?.checksum).toMatch(/^[a-f0-9]{64}$/);
  });

  it("loads the same pack from a zip, including a GitHub-style top-level folder", () => {
    const direct = loadPack({ archive: toZip(fixtureFiles()) });
    const nested = loadPack({ archive: toZip(fixtureFiles(), "example-cert-main/") });
    expect(direct.ok).toBe(true);
    expect(nested.ok).toBe(true);
    expect(nested.pack?.checksum).toBe(direct.pack?.checksum);
  });

  it("reports coverage per objective", () => {
    const pack = validatePack(fixtureFiles()).pack!;
    const c = coverageReport(pack);
    expect(c.totals.questions).toBe(3);
    const a2 = c.objectives.find((o) => o.objectiveId === "A.2")!;
    expect(a2.questions).toBe(1); // question mapped to child A.2.a counts for A.2
    expect(a2.gaps).toContain("no lesson");
  });
});

describe("integrity", () => {
  it("rejects a file whose hash does not match the manifest", () => {
    const files = mutate(fixtureFiles(), "glossary.json", (j) => (j.items[0].definition = "changed"), false);
    const r = validatePack(files);
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.file === "glossary.json" && /SHA-256/.test(e.message))).toBe(true);
  });

  it("rejects files not listed in the manifest", () => {
    const files = new Map(fixtureFiles());
    files.set("assets/extra.png", new Uint8Array([1, 2, 3]));
    expect(validatePack(files).errors.some((e) => /not listed/.test(e.message))).toBe(true);
  });

  it("rejects missing required files", () => {
    const files = new Map(fixtureFiles());
    files.delete("LICENSE");
    expect(validatePack(files).ok).toBe(false);
  });

  it("rejects packs that need a newer app", () => {
    const files = mutate(fixtureFiles(), "manifest.json", (m) => (m.minAppVersion = "99.0.0"));
    expect(validatePack(files).errors.some((e) => /requires CertForge/.test(e.message))).toBe(true);
  });
});

describe("content rules", () => {
  it("rejects references to unknown objectives", () => {
    const files = mutate(fixtureFiles(), "questions.json", (j) => (j.items[0].objectiveIds = ["Z.9"]));
    expect(validatePack(files).errors.some((e) => /Unknown objective "Z.9"/.test(e.message))).toBe(true);
  });

  it("rejects answers that point at missing choices", () => {
    const files = mutate(fixtureFiles(), "questions.json", (j) => (j.items[0].answer.choiceId = "zz"));
    expect(validatePack(files).errors.some((e) => /unknown choice/.test(e.message))).toBe(true);
  });

  it("rejects multiple-answer questions where every choice is correct", () => {
    const files = mutate(fixtureFiles(), "questions.json", (j) => (j.items[1].answer.choiceIds = ["a", "b", "c"]));
    expect(validatePack(files).errors.some((e) => /must be incorrect/.test(e.message))).toBe(true);
  });

  it("rejects ordering answers that omit items", () => {
    const files = mutate(fixtureFiles(), "questions.json", (j) => (j.items[2].answer.order = ["s1", "s2"]));
    expect(validatePack(files).errors.some((e) => /every item exactly once/.test(e.message))).toBe(true);
  });

  it("rejects duplicate ids", () => {
    const files = mutate(fixtureFiles(), "questions.json", (j) => (j.items[1].id = "exq-001"));
    expect(validatePack(files).errors.some((e) => /Duplicate question id/.test(e.message))).toBe(true);
  });

  it("rejects domain weights that do not sum to 100", () => {
    const files = mutate(fixtureFiles(), "objectives.json", (j) => (j.domains[0].weight = 10));
    expect(validatePack(files).errors.some((e) => /sum to 100/.test(e.message))).toBe(true);
  });

  it("rejects script injection in lessons and questions", () => {
    const files = new Map(fixtureFiles());
    files.set("lessons/a1-alpha-widgets.md", enc.encode("# Hi\n<script>alert(1)</script>"));
    resign(files);
    expect(validatePack(files).errors.some((e) => /raw HTML <script>/.test(e.message))).toBe(true);

    const q = mutate(fixtureFiles(), "questions.json", (j) => (j.items[0].explanation = "[click](javascript:alert(1))"));
    expect(validatePack(q).errors.some((e) => /script or data URL/.test(e.message))).toBe(true);
  });

  it("rejects non-http URLs in resources", () => {
    const withRes = new Map(fixtureFiles());
    withRes.set("resources.json", enc.encode(JSON.stringify({ items: [{ id: "r1", title: "x", provider: "p", url: "javascript:alert(1)", format: "article", cost: "free", verifiedAt: "2026-12-17" }] })));
    resign(withRes);
    expect(validatePack(withRes).ok).toBe(false);
  });
});

describe("malicious archives", () => {
  it("rejects path traversal entries", () => {
    const zip = zipSync({ "manifest.json": strToU8("{}"), "../../etc/evil.json": strToU8("{}") });
    const r = loadPack({ archive: zip });
    expect(r.ok).toBe(false);
    expect(r.errors[0]!.message).toMatch(/Unsafe/);
  });

  it("rejects absolute and backslash paths", () => {
    expect(checkPath("/etc/passwd.json")).toMatch(/absolute/);
    expect(checkPath("C:/x.json")).toMatch(/absolute/);
    expect(checkPath("lessons\\..\\x.md")).toMatch(/backslash/);
    expect(checkPath("lessons/./x.md")).toMatch(/traversal/);
    expect(checkPath("lessons/x.md")).toBeNull();
  });

  it("rejects executable and script-capable file types", () => {
    expect(checkPath("assets/run.sh")).toMatch(/not allowed/);
    expect(checkPath("assets/logo.svg")).toMatch(/not allowed/);
    expect(checkPath("lessons/page.html")).toMatch(/not allowed/);
    expect(checkPath("assets/.hidden.png")).toMatch(/hidden/);
  });

  it("stops zip bombs while inflating", () => {
    const big = new Uint8Array(30 * 1024 * 1024); // 30 MiB of zeros compresses to ~30 KiB
    const zip = zipSync({ "manifest.json": big }, { level: 9 });
    expect(zip.byteLength).toBeLessThan(200 * 1024);
    const r = loadPack({ archive: zip });
    expect(r.ok).toBe(false);
    expect(r.errors[0]!.message).toMatch(/size limit/);
  });

  it("rejects oversized archives before reading them", () => {
    const r = loadPack({ archive: new Uint8Array(10) }, { limits: { maxArchiveBytes: 5, maxTotalBytes: 100, maxFileBytes: 100, maxFiles: 10 } });
    expect(r.errors[0]!.message).toMatch(/exceeds/);
  });

  it("rejects garbage that is not a zip", () => {
    expect(loadPack({ archive: enc.encode("not a zip at all") }).ok).toBe(false);
  });

  it("rejects case-insensitive duplicate names", () => {
    expect(() => readPackArchive(zipSync({ "LICENSE": strToU8("a"), "lessons/A.md": strToU8("a"), "lessons/a.md": strToU8("b") }))).toThrow(/Duplicate/);
  });

  it("rejects symbolic links in pack directories", () => {
    const dir = mkdtempSync(join(tmpdir(), "cf-pack-"));
    mkdirSync(join(dir, "lessons"));
    writeFileSync(join(dir, "LICENSE"), "x");
    try {
      symlinkSync(join(dir, "LICENSE"), join(dir, "lessons", "link.md"));
    } catch {
      return; // creating symlinks needs privileges on Windows; covered on Linux CI
    }
    expect(() => readPackDirectory(dir)).toThrow(/Symbolic links/);
  });
});

describe("markdown", () => {
  it("allows ordinary markdown and code containing HTML", () => {
    expect(findUnsafeMarkdown("Use `<script>` tags carefully\n\n```html\n<div onclick=x>\n```")).toBeNull();
    expect(findUnsafeMarkdown("Press <kbd>Ctrl</kbd>")).toBeNull();
  });

  it("renders sanitized HTML", () => {
    const html = renderMarkdown("**bold** <img src=x onerror=alert(1)> [x](https://example.org) [y](javascript:alert(1))");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });
});

describe("install planning", () => {
  const pack = validatePack(fixtureFiles()).pack!;

  it("plans a fresh install", () => {
    const plan = planInstall(pack, null);
    expect(plan.action).toBe("install");
    if (plan.action === "install") expect(plan.objectives.created).toEqual(["A.1", "A.2", "A.2.a", "B.1"]);
  });

  it("is a no-op for identical contents", () => {
    const plan = planInstall(pack, { version: "1.0.0", checksum: pack.checksum, domainIds: ["A", "B"], objectiveIds: ["A.1", "A.2", "A.2.a", "B.1"] });
    expect(plan.action).toBe("unchanged");
  });

  it("keeps matching ids and retires removed ones on update", () => {
    const plan = planInstall(pack, { version: "0.9.0", checksum: "old", domainIds: ["A", "B"], objectiveIds: ["A.1", "B.1", "B.2"] });
    expect(plan.action).toBe("update");
    if (plan.action === "update") {
      expect(plan.objectives.updated).toEqual(["A.1", "B.1"]);
      expect(plan.objectives.created).toEqual(["A.2", "A.2.a"]);
      expect(plan.objectives.retired).toEqual(["B.2"]);
    }
  });

  it("refuses downgrades and same-version content changes", () => {
    expect(planInstall(pack, { version: "2.0.0", checksum: "x", domainIds: [], objectiveIds: [] }).action).toBe("refused");
    expect(planInstall(pack, { version: "1.0.0", checksum: "x", domainIds: [], objectiveIds: [] }).action).toBe("refused");
    expect(planInstall(pack, { version: "2.0.0", checksum: "x", domainIds: [], objectiveIds: [] }, { allowDowngrade: true }).action).toBe("update");
  });
});
