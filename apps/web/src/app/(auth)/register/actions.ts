"use server";
import { getSetting } from "@certforge/database";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/form-message";
import { getAuth } from "@/server/auth";
import { db } from "@/server/db";
import { findUsableInvite } from "@/server/invites";
import { rateLimit } from "@/server/rate-limit";
import { createUserWithPassword, newUserSchema, UserExistsError } from "@/server/users";

export async function register(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("register", 10, 15 * 60_000))) return { message: "Too many attempts. Wait 15 minutes and try again." };
  const d = db();
  const policy = await getSetting(d, "registration_policy");
  const token = String(form.get("invite") ?? "") || null;
  if (policy === "closed") return { message: "Registration is closed." };
  const invite = await findUsableInvite(d, token);
  if (!invite && policy !== "open") return { message: "Registration requires a valid invitation." };

  const parsed = newUserSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  if (invite?.email && invite.email.toLowerCase() !== parsed.data.email) {
    return { message: "This invitation was issued for a different email address.", errors: { email: "Use the invited email address" } };
  }

  try {
    const role = invite && (invite.role === "editor" || invite.role === "admin") ? invite.role : "user";
    const user = await createUserWithPassword(d, parsed.data, role);
    if (invite) {
      // Single use: only succeeds if still unused (guards against concurrent use of one link).
      const claimed = await d.invite.updateMany({ where: { id: invite.id, usedAt: null }, data: { usedAt: new Date(), usedById: user.id } });
      if (claimed.count === 0) {
        await d.user.delete({ where: { id: user.id } });
        return { message: "This invitation has already been used." };
      }
    }
    await d.auditLog.create({ data: { actorId: user.id, action: invite ? "user.registered_with_invite" : "user.registered", targetType: "user", targetId: user.id, metadata: { role } } });
  } catch (e) {
    if (e instanceof UserExistsError) return { message: e.message };
    throw e;
  }
  await getAuth().api.signInEmail({ body: { email: parsed.data.email, password: parsed.data.password }, headers: await headers() });
  redirect("/onboarding");
}
