import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { shellProps } from "@/server/shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile?.onboardingCompletedAt) redirect("/onboarding");
  return <AppShell {...await shellProps(user)}>{children}</AppShell>;
}
