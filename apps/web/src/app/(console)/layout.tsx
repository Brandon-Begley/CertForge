import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { requireRole } from "@/server/session";
import { shellProps } from "@/server/shell";

export const dynamic = "force-dynamic";

/** Administration does not require learner onboarding, so an admin can install packs first. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("admin");
  return <AppShell {...await shellProps(user)}>{children}</AppShell>;
}
