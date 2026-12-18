/**
 * Authenticated encryption for integration secrets at rest (ADR-0007).
 * Format: v1:<keyId>:<iv>:<tag>:<ciphertext>  (base64url parts)
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

export interface EncryptionKey {
  id: string;
  key: Buffer;
}

export function keyFromBytes(key: Buffer): EncryptionKey {
  if (key.length !== KEY_BYTES) throw new Error(`Encryption key must be ${KEY_BYTES} bytes, got ${key.length}`);
  return { id: createHash("sha256").update(key).digest("hex").slice(0, 8), key };
}

/** Parse a base64 (or base64url) encoded 32-byte key. */
export function keyFromBase64(value: string): EncryptionKey {
  return keyFromBytes(Buffer.from(value.trim(), value.includes("-") || value.includes("_") ? "base64url" : "base64"));
}

/**
 * Load the deployment key: CERTFORGE_ENCRYPTION_KEY if set, otherwise a key file in the data directory,
 * generated (mode 0600) on first use.
 */
export function loadOrCreateKey(options: { envValue?: string | undefined; keyFile: string }): EncryptionKey {
  if (options.envValue && options.envValue.trim() !== "") return keyFromBase64(options.envValue);
  if (existsSync(options.keyFile)) {
    return keyFromBase64(readFileSync(options.keyFile, "utf8"));
  }
  mkdirSync(dirname(options.keyFile), { recursive: true });
  const key = randomBytes(KEY_BYTES);
  writeFileSync(options.keyFile, key.toString("base64") + "\n", { mode: 0o600, flag: "wx" });
  try {
    chmodSync(options.keyFile, 0o600);
  } catch {
    // chmod is not meaningful on some filesystems (e.g. Windows); the file was created with 0600 where supported.
  }
  return keyFromBytes(key);
}

export function encryptSecret(plaintext: string, k: EncryptionKey): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, k.key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", k.id, iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(":");
}

export function decryptSecret(payload: string, keys: EncryptionKey | EncryptionKey[]): string {
  const parts = payload.split(":");
  if (parts.length !== 5 || parts[0] !== "v1") throw new Error("Unsupported secret format");
  const [, keyId, iv, tag, data] = parts as [string, string, string, string, string];
  const candidates = Array.isArray(keys) ? keys : [keys];
  const k = candidates.find((c) => c.id === keyId);
  if (!k) throw new Error("No encryption key matches this secret (was the key file lost or rotated?)");
  const decipher = createDecipheriv(ALGORITHM, k.key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

export function sha256Hex(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Constant-time comparison of two strings (compares SHA-256 digests so lengths do not leak). */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

/** URL-safe random token with `bytes` of entropy. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}
