import { getSetting } from "@certforge/database";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { db } from "@/server/db";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile?.onboardingCompletedAt) redirect("/onboarding");
  const [instanceName, jar] = await Promise.all([getSetting(db(), "instance_name"), cookies()]);
  return (
    <AppShell user={{ name: user.name, username: user.username, role: user.role }} instanceName={instanceName} initialCollapsed={jar.get("cf_sidebar")?.value === "collapsed"}>
      {children}
    </AppShell>
  );
}
