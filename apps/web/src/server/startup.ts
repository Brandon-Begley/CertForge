import { createLogger, loadOrCreateKey } from "@certforge/core";
import { getDb } from "@certforge/database";
import { join } from "node:path";
import { env } from "./env";
import { prepareSetup } from "./setup";

const log = createLogger("web");

/** Runs once when the Node.js server starts (instrumentation.ts). Never throws: startup problems are logged. */
export async function onServerStart() {
  try {
    const e = env();
    // Make sure the encryption key exists (or is valid) before anyone stores secrets.
    loadOrCreateKey({ envValue: e.CERTFORGE_ENCRYPTION_KEY, keyFile: join(e.CERTFORGE_DATA_DIR, "secrets", "encryption.key") });
    // The first-run line must be visible in plain logs, so print it directly as well as structured.
    await prepareSetup(getDb(), e.CERTFORGE_SETUP_TOKEN, e.CERTFORGE_URL, (msg) => {
      console.log(`\n  ${msg}\n`);
    });
    log.info("CertForge web started", { url: e.CERTFORGE_URL });
  } catch (error) {
    log.error("Startup check failed", { error });
  }
}
