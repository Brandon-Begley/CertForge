"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";

/** Enroll in a certification (or resume an existing enrollment) and make it the active one. */
export async function studyCertification(form: FormData) {
  const user = await requireUser();
  const packRowId = String(form.get("packRowId") ?? "");
  const d = db();
  const pack = await d.certificationPack.findFirst({ where: { id: packRowId, enabled: true } });
  if (!pack) return;
  await d.$transaction(async (tx) => {
    const enrollment = await tx.enrollment.upsert({
      where: { userId_packRowId: { userId: user.id, packRowId: pack.id } },
      create: { userId: user.id, packRowId: pack.id },
      update: { status: "active" },
    });
    await tx.userProfile.update({ where: { userId: user.id }, data: { activeEnrollmentId: enrollment.id } });
  });
  revalidatePath("/", "layout");
  // Only the redesign preview may ask to come back to itself; anything else goes to the dashboard.
  redirect(form.get("next") === "/preview" ? "/preview" : "/dashboard");
}
