import "server-only";
import { loadOrCreateKey, type EncryptionKey } from "@certforge/core";
import { join } from "node:path";
import { env } from "./env";

let key: EncryptionKey | null = null;

/** The deployment's secret-encryption key (ADR-0007), shared with the worker through the data volume. */
export function encryptionKey(): EncryptionKey {
  if (key) return key;
  const e = env();
  key = loadOrCreateKey({ envValue: e.CERTFORGE_ENCRYPTION_KEY, keyFile: join(e.CERTFORGE_DATA_DIR, "secrets", "encryption.key") });
  return key;
}

export function deliveryEnv() {
  return { key: encryptionKey(), baseUrl: env().CERTFORGE_URL };
}
