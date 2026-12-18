import "server-only";
import { safeEqual, sha256Hex } from "@certforge/core";
import { getSetting, setSetting, type Db } from "@certforge/database";

/**
 * First-run setup (ADR-0008, revised). By default the first visitor to /setup creates the administrator
 * with a username and password, so keep a new instance where only you can reach it until setup is done.
 *
 * Optional hardening for an instance reachable by others before setup: set CERTFORGE_SETUP_TOKEN
 * (16+ characters) in .env and /setup will also ask for it.
 */
export async function prepareSetup(db: Db, envToken: string | undefined, url: string, log: (msg: string) => void) {
  if ((await getSetting(db, "setup_completed_at")) !== null) return;
  const admins = await db.user.count({ where: { role: "admin" } });
  if (admins > 0) return;
  const useToken = !!envToken && envToken.length >= 16;
  // Always rewrite, so removing the variable from .env also removes the requirement.
  await setSetting(db, "setup_token_hash", useToken ? sha256Hex(envToken) : null);
  if (envToken && !useToken) log("CERTFORGE_SETUP_TOKEN is shorter than 16 characters and was ignored.");
  log(
    useToken
      ? `CertForge is not set up yet. Open ${url}/setup and enter the CERTFORGE_SETUP_TOKEN from your .env.`
      : `CertForge is not set up yet. Open ${url}/setup to create the administrator account.`,
  );
}

/** True when /setup must also ask for CERTFORGE_SETUP_TOKEN. */
export async function setupTokenRequired(db: Db): Promise<boolean> {
  return (await getSetting(db, "setup_token_hash")) !== null;
}

/** Passes when no token is configured; otherwise the token must match. */
export async function verifySetupToken(db: Db, token: string): Promise<boolean> {
  const hash = await getSetting(db, "setup_token_hash");
  if (!hash) return true;
  if (!token) return false;
  return safeEqual(sha256Hex(token.trim()), hash);
}

