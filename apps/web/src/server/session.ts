import "server-only";
import { getSetting } from "@certforge/database";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { db } from "./db";

export type Role = "user" | "editor" | "admin";
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: Role;
}

const ROLE_RANK: Record<Role, number> = { user: 0, editor: 1, admin: 2 };

function normalizeRole(role: unknown): Role {
  return role === "admin" || role === "editor" ? role : "user";
}

/** Current user or null. Re-reads role and ban status from the database on every request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const row = await db().user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, username: true, role: true, banned: true },
  });
  if (!row || row.banned) return null;
  return { id: row.id, name: row.name, email: row.email, username: row.username, role: normalizeRole(row.role) };
});

export const isSetupComplete = cache(async () => (await getSetting(db(), "setup_completed_at")) !== null);

/** Use in pages and server actions. Redirects to setup or sign-in when needed. */
export async function requireUser(): Promise<SessionUser> {
  if (!(await isSetupComplete())) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

export async function requireRole(min: Role): Promise<SessionUser> {
  const user = await requireUser();
  if (ROLE_RANK[user.role] < ROLE_RANK[min]) redirect("/dashboard?denied=1");
  return user;
}

export function hasRole(user: SessionUser, min: Role) {
  return ROLE_RANK[user.role] >= ROLE_RANK[min];
}
