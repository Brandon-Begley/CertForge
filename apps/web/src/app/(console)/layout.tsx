import { getSetting } from "@certforge/database";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { db } from "@/server/db";
import { requireRole } from "@/server/session";

export const dynamic = "force-dynamic";

/** Administration does not require learner onboarding, so an admin can install packs first. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("admin");
  const [instanceName, jar] = await Promise.all([getSetting(db(), "instance_name"), cookies()]);
  return (
    <AppShell user={{ name: user.name, username: user.username, role: user.role }} instanceName={instanceName} initialCollapsed={jar.get("cf_sidebar")?.value === "collapsed"}>
      {children}
    </AppShell>
  );
}
