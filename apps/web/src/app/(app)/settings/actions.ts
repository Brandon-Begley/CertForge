"use server";
import { revalidatePath } from "next/cache";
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
