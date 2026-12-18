import "server-only";
import { sha256Hex } from "@certforge/core";
import type { Db } from "@certforge/database";

/** Returns the invite if the token is valid, unused, unrevoked and unexpired. */
export async function findUsableInvite(db: Db, token: string | null | undefined) {
  if (!token || token.length < 20 || token.length > 100) return null;
  const invite = await db.invite.findUnique({ where: { tokenHash: sha256Hex(token) } });
  if (!invite || invite.usedAt || invite.revokedAt || invite.expiresAt < new Date()) return null;
  return invite;
}
