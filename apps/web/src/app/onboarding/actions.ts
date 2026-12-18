"use server";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/form-message";
import { COMMON_CERTIFICATIONS } from "@/lib/common-certifications";
import { db } from "@/server/db";
import { onboardingSchema } from "@/server/profile-schema";
import { requireUser } from "@/server/session";

export async function completeOnboarding(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = { ...Object.fromEntries(form), studyDays: form.getAll("studyDays"), priorCertifications: form.getAll("priorCertifications") };
  const parsed = onboardingSchema.safeParse(raw);
  if (!parsed.success) {
    return { message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const v = parsed.data;
  const d = db();
  const pack = await d.certificationPack.findFirst({ where: { id: v.packRowId, enabled: true } });
  if (!pack) return { message: "That certification is not available.", errors: { packRowId: "Not available" } };

  // "None" wins over any other selection. Unknown IDs are ignored.
  const listed = v.priorNone ? [] : v.priorCertifications.flatMap((id) => COMMON_CERTIFICATIONS.get(id) ?? []);
  const other = v.priorNone ? [] : v.priorOther.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  if (!v.priorNone && listed.length === 0 && other.length === 0) {
    return { message: "Check the highlighted fields.", errors: { priorCertifications: "Pick the certifications you hold, or None." } };
  }
  const prior = [...new Set([...listed, ...other.map((n) => n.slice(0, 120))])]
    .slice(0, 30)
    .map((name) => ({ userId: user.id, name }));

  await d.$transaction(async (tx) => {
    const enrollment = await tx.enrollment.upsert({
      where: { userId_packRowId: { userId: user.id, packRowId: pack.id } },
      create: { userId: user.id, packRowId: pack.id, targetExamDate: v.examDate ? new Date(`${v.examDate}T00:00:00Z`) : null },
      update: { status: "active", targetExamDate: v.examDate ? new Date(`${v.examDate}T00:00:00Z`) : null },
    });
    const profileData = {
      timezone: v.timezone,
      experienceLevel: v.experienceLevel,
      studyDays: [...new Set(v.studyDays)].sort(),
      dailyStudyMinutes: v.dailyStudyMinutes,
      notificationPrefs: { dailyReminder: v.notifyDailyReminder, weeklySummary: v.notifyWeeklySummary, examCountdown: v.notifyExamCountdown },
      onboardingCompletedAt: new Date(),
      activeEnrollmentId: enrollment.id,
    };
    await tx.userProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...profileData }, update: profileData });
    await tx.priorCertification.deleteMany({ where: { userId: user.id } });
    if (prior.length) await tx.priorCertification.createMany({ data: prior });
  });
  redirect("/dashboard");
}
