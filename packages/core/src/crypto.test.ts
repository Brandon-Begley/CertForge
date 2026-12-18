import { mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, keyFromBytes, loadOrCreateKey, randomToken, safeEqual } from "./crypto";
import { randomBytes } from "node:crypto";

describe("secret encryption", () => {
  const k = keyFromBytes(randomBytes(32));

  it("round-trips and never contains the plaintext", () => {
    const secret = "https://discord.com/api/webhooks/123/abcDEF";
    const enc = encryptSecret(secret, k);
    expect(enc.startsWith(`v1:${k.id}:`)).toBe(true);
    expect(enc).not.toContain("abcDEF");
    expect(decryptSecret(enc, k)).toBe(secret);
  });

  it("uses a fresh IV each time", () => {
    expect(encryptSecret("x", k)).not.toBe(encryptSecret("x", k));
  });

  it("rejects tampered ciphertext", () => {
    const enc = encryptSecret("hello", k);
    const parts = enc.split(":");
    const data = Buffer.from(parts[4]!, "base64url");
    data[0] = data[0]! ^ 0xff;
    parts[4] = data.toString("base64url");
    expect(() => decryptSecret(parts.join(":"), k)).toThrow();
  });

  it("refuses to decrypt with the wrong key", () => {
    const other = keyFromBytes(randomBytes(32));
    expect(() => decryptSecret(encryptSecret("hello", k), other)).toThrow(/No encryption key/);
  });

  it("supports key rotation by trying the matching key id", () => {
    const old = keyFromBytes(randomBytes(32));
    const enc = encryptSecret("rotated", old);
    expect(decryptSecret(enc, [k, old])).toBe("rotated");
  });

  it("rejects keys of the wrong length", () => {
    expect(() => keyFromBytes(randomBytes(16))).toThrow();
  });
});

describe("key file", () => {
  it("creates a key on first use and reuses it", () => {
    const dir = mkdtempSync(join(tmpdir(), "cf-key-"));
    const file = join(dir, "secrets", "encryption.key");
    const a = loadOrCreateKey({ keyFile: file });
    const b = loadOrCreateKey({ keyFile: file });
    expect(a.id).toBe(b.id);
    expect(readFileSync(file, "utf8").trim().length).toBeGreaterThan(40);
    if (process.platform !== "win32") expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it("prefers the environment value", () => {
    const env = randomBytes(32).toString("base64");
    const dir = mkdtempSync(join(tmpdir(), "cf-key-"));
    const k = loadOrCreateKey({ envValue: env, keyFile: join(dir, "unused.key") });
    expect(k.key.toString("base64")).toBe(env);
  });
});

describe("tokens", () => {
  it("generates distinct url-safe tokens", () => {
    const t = randomToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(t).not.toBe(randomToken());
  });
  it("compares in constant time semantics", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
