"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteOwnAccount } from "@/server/account-data";
import { audit } from "@/server/audit";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { examDateSchema, studyPrefsSchema } from "@/server/profile-schema";
import { requireUser } from "@/server/session";

const fail = (e: z.ZodError): FormState => ({ message: "Check the highlighted fields.", errors: Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message])) });

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z.object({ name: z.string().trim().min(1, "Enter a name").max(80) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  await db().user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function updateStudyPrefs(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = studyPrefsSchema
    .extend({ experienceLevel: z.enum(["new_to_it", "some_experience", "working_professional", "expert"]), newCardsPerDay: z.coerce.number().int().min(0).max(200).default(20) })
    .safeParse({ ...Object.fromEntries(form), studyDays: form.getAll("studyDays") });
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  await db().userProfile.update({
    where: { userId: user.id },
    data: { timezone: v.timezone, studyDays: [...new Set(v.studyDays)].sort(), dailyStudyMinutes: v.dailyStudyMinutes, experienceLevel: v.experienceLevel, autoTrackStudy: form.get("autoTrackStudy") === "on", newCardsPerDay: v.newCardsPerDay },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Study preferences saved." };
}

export async function updateExamDate(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z.object({ examDate: examDateSchema }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const study = await getActiveStudy(user.id);
  if (!study) return { message: "Choose a certification first." };
  await db().enrollment.update({
    where: { id: study.enrollment.id },
    data: { targetExamDate: parsed.data.examDate ? new Date(`${parsed.data.examDate}T00:00:00Z`) : null },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: parsed.data.examDate ? "Exam date saved." : "Exam date cleared. You can study without a date." };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z
    .object({ password: z.string().min(1, "Enter your password").max(128), confirm: z.string() })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const expected = user.username ?? user.email;
  if (parsed.data.confirm.trim() !== expected) return { message: `Type ${expected} to confirm.`, errors: { confirm: `Type ${expected} exactly.` } };
  const result = await deleteOwnAccount(user.id, parsed.data.password);
  if (!result.ok) {
    if (result.reason === "last_admin") return { message: "You're the only administrator. Make someone else an administrator first, so the server isn't left without one." };
    if (result.reason === "no_password") return { message: "This account has no password, so it can't be confirmed. Ask an administrator to remove it." };
    return { message: "That password is incorrect.", errors: { password: "Incorrect password." } };
  }
  // The person no longer exists, so the audit entry has no actor; it keeps only the old account id.
  await audit(null, "account.deleted_by_owner", { type: "user", id: user.id });
  redirect("/sign-in?deleted=1");
}
