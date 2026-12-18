"use server";
import { createLogger } from "@certforge/core";
import { getSetting, setSetting, syncBundledPacks } from "@certforge/database";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { getAuth } from "@/server/auth";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { rateLimit } from "@/server/rate-limit";
import { verifySetupToken } from "@/server/setup";
import { placeholderEmail } from "@/lib/no-email";
import { createUserWithPassword, passwordSchema, usernameSchema, UserExistsError } from "@/server/users";

const log = createLogger("setup");

const schema = z
  .object({
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email address, or leave it empty").max(254)]).default(""),
    token: z.string().trim().default(""),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "The passwords do not match" });

export async function completeSetup(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("setup", 10, 15 * 60_000))) return { message: "Too many attempts. Wait 15 minutes and try again." };
  const d = db();
  if ((await getSetting(d, "setup_completed_at")) !== null) redirect("/sign-in");

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const input = parsed.data;
  if (!(await verifySetupToken(d, input.token))) return { message: "That setup token does not match CERTFORGE_SETUP_TOKEN in .env.", errors: { token: "Invalid token" } };
  const email = input.email || placeholderEmail(input.username);

  try {
    // Re-check inside a transaction so two concurrent submissions cannot both create an admin.
    const user = await createUserWithPassword(d, { name: input.username, username: input.username, email, password: input.password }, "user");
    const promoted = await d.$transaction(async (tx) => {
      const admins = await tx.user.count({ where: { role: "admin" } });
      if (admins > 0) return false;
      await tx.user.update({ where: { id: user.id }, data: { role: "admin" } });
      await setSetting(tx, "setup_completed_at", new Date().toISOString());
      await setSetting(tx, "setup_token_hash", null);
      // Invited people only: nobody else can sign up until the admin sends an invitation link.
      await setSetting(tx, "registration_policy", "invite");
      await tx.auditLog.create({ data: { actorId: user.id, action: "setup.completed", metadata: { registrationPolicy: "invite", tokenUsed: input.token !== "" } } });
      return true;
    });
    if (!promoted) {
      await d.user.delete({ where: { id: user.id } });
      return { message: "Setup was already completed by someone else." };
    }
  } catch (e) {
    if (e instanceof UserExistsError) return { message: e.message };
    log.error("setup failed", { error: e });
    return { message: "Setup failed. Check the server log for details." };
  }

  // Install bundled certification packs so onboarding can offer them.
  try {
    const results = await syncBundledPacks(d, env().CERTFORGE_PACKS_DIR);
    for (const r of results) if (!r.report.ok) log.warn("bundled pack rejected", { dir: r.dir, errors: r.report.errors.slice(0, 5) });
  } catch (e) {
    log.error("bundled pack sync failed", { error: e });
  }

  await getAuth().api.signInEmail({ body: { email, password: input.password }, headers: await headers() });
  redirect("/onboarding");
}
