import "@fontsource-variable/roboto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { PreviewShell } from "@/components/cfx/shell";
import { db } from "@/server/db";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Redesign preview" };

/** Redesign prototype. Signed-in only; uses the same data and actions as the main app. */
export default async function PreviewLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile?.onboardingCompletedAt) redirect("/onboarding");
  const [enrollments, jar] = await Promise.all([
    db().enrollment.findMany({ where: { userId: user.id, pack: { enabled: true } }, select: { id: true, packRowId: true, pack: { select: { name: true, examCode: true } } } }),
    cookies(),
  ]);
  return (
    <Suspense>
      <PreviewShell
        user={{ name: user.name, isAdmin: user.role === "admin" }}
        enrollments={enrollments.map((e) => ({ packRowId: e.packRowId, name: e.pack.name, examCode: e.pack.examCode, active: e.id === profile.activeEnrollmentId }))}
        initialRail={jar.get("cfx_rail")?.value === "1"}
      >
        {children}
      </PreviewShell>
    </Suspense>
  );
}
