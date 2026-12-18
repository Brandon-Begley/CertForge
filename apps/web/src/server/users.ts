import "server-only";
import { randomUUID } from "node:crypto";
import type { Db } from "@certforge/database";
import { z } from "zod";
import { getAuth } from "./auth";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(32)
  .regex(/^[a-zA-Z0-9_.]+$/, "Use letters, digits, '.' and '_' only");
export const passwordSchema = z.string().min(12, "Use at least 12 characters").max(128);
export const newUserSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  username: usernameSchema,
  password: passwordSchema,
});
export type NewUser = z.infer<typeof newUserSchema>;

export class UserExistsError extends Error {}

/**
 * Create a user with a credential account, the same rows Better Auth's sign-up creates, using Better Auth's
 * own password hasher. Used by setup, invite/open registration and admin-created accounts.
 */
export async function createUserWithPassword(db: Db, input: NewUser, role: "user" | "editor" | "admin" = "user") {
  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(input.password);
  const username = input.username.toLowerCase();
  const clash = await db.user.findFirst({ where: { OR: [{ email: input.email }, { username }] }, select: { id: true } });
  if (clash) throw new UserExistsError("An account with that email or username already exists");
  const id = randomUUID();
  return db.user.create({
    data: {
      id,
      name: input.name,
      email: input.email,
      username,
      displayUsername: input.username,
      role,
      accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: hash } },
    },
  });
}
