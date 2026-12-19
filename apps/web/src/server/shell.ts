import "server-only";
import { getSetting } from "@certforge/database";
import { cookies } from "next/headers";
import type { Enrollment } from "@/components/shell/app-shell";
import { db } from "./db";
import { getProfile } from "./learner";
import type { SessionUser } from "./session";

/** Everything the app shell needs: instance name, the user's certifications and the sidebar state. */
export async function shellProps(user: SessionUser) {
  const [instanceName, jar, profile, enrollments, unread] = await Promise.all([
    getSetting(db(), "instance_name"),
    cookies(),
    getProfile(user.id),
    db().enrollment.findMany({
      where: { userId: user.id, status: "active", pack: { enabled: true } },
      orderBy: { startedAt: "asc" },
      select: { id: true, packRowId: true, pack: { select: { name: true, examCode: true, vendorName: true } } },
    }),
    db().notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  return {
    user: { name: user.name, username: user.username, role: user.role },
    instanceName: instanceName ?? "CertForge",
    initialCollapsed: jar.get("cf_sidebar")?.value === "collapsed",
    unread,
    enrollments: enrollments.map(
      (e): Enrollment => ({ packRowId: e.packRowId, name: e.pack.name, examCode: e.pack.examCode, vendor: e.pack.vendorName, active: e.id === profile?.activeEnrollmentId }),
    ),
  };
}
