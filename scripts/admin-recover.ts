/**
 * Offline account recovery for operators with shell access to the deployment.
 *
 *   pnpm admin:recover <username-or-email> [--make-admin] [--unban]
 *   docker compose run --rm migrate pnpm --dir /src admin:recover <username-or-email>
 *
 * Sets a new random temporary password, revokes every session for the account, optionally restores
 * admin rights or lifts a suspension, and records the action in the audit log. The temporary password
 * is printed once to this terminal only. There is no web endpoint for this on purpose.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomToken } from "@certforge/core";
import { createPrismaClient } from "@certforge/database";
import { hashPassword } from "better-auth/crypto";
import { config } from "dotenv";

const rootEnv = resolve(import.meta.dirname, "../.env");
if (!process.env.DATABASE_URL && existsSync(rootEnv)) config({ path: rootEnv, quiet: true });

const args = process.argv.slice(2);
const identifier = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
if (!identifier || !process.env.DATABASE_URL) {
  console.error("Usage: pnpm admin:recover <username-or-email> [--make-admin] [--unban]   (DATABASE_URL must be set)");
  process.exit(2);
}
const makeAdmin = args.includes("--make-admin");
const unban = args.includes("--unban");

const db = createPrismaClient(process.env.DATABASE_URL);
try {
  const user = await db.user.findFirst({ where: { OR: [{ email: identifier }, { username: identifier }] } });
  if (!user) {
    console.error(`No account matches "${identifier}".`);
    process.exit(1);
  }
  const password = randomToken(18);
  const hash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    const updated = await tx.account.updateMany({ where: { userId: user.id, providerId: "credential" }, data: { password: hash } });
    if (updated.count === 0) throw new Error("This account has no password login to reset.");
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.user.update({ where: { id: user.id }, data: { ...(makeAdmin ? { role: "admin" } : {}), ...(unban ? { banned: false } : {}) } });
    await tx.auditLog.create({
      data: { actorId: null, action: "user.recovered_offline", targetType: "user", targetId: user.id, metadata: { makeAdmin, unban } },
    });
  });
  console.log(`\nAccount @${user.username ?? user.email} recovered. All of its sessions were signed out.`);
  if (makeAdmin) console.log("Role: admin");
  if (unban) console.log("Suspension lifted.");
  console.log(`\nTemporary password (shown once): ${password}\nSign in and change it under Settings → Account.\n`);
} finally {
  await db.$disconnect();
}
