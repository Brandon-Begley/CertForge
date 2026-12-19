import { LAB_TYPES, isLabType, maxRoundSize, parseLabParams } from "@certforge/drills";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StudyTracker } from "@/components/study-tracker";
import { db } from "@/server/db";
import { getActiveStudy, getTrackerState } from "@/server/learner";
import { requireUser } from "@/server/session";
import { DrillRunner } from "./runner";

export const metadata: Metadata = { title: "Drill" };
export const dynamic = "force-dynamic";

export default async function DrillPage({ params }: { params: Promise<{ key: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const { key } = await params;
  const lab = await db().lab.findFirst({ where: { packRowId: study.pack.id, key: decodeURIComponent(key), retiredAt: null } });
  if (!lab || !isLabType(lab.labType)) notFound();
  const parsed = parseLabParams(lab.labType, lab.params);
  if (!parsed.ok) notFound();
  const type = LAB_TYPES[lab.labType];
  const tracker = await getTrackerState(study);
  const max = maxRoundSize(lab.labType, parsed.params);
  const sizes = [5, 10, 20].filter((n) => n <= max);
  if (sizes.length === 0 || (Number.isFinite(max) && max < 20 && !sizes.includes(max))) sizes.push(max);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-5">
      <Link href="/drills" className="inline-flex w-fit items-center gap-1 text-[14px] text-accent">
        <ChevronLeft className="size-4" aria-hidden="true" /> All drills
      </Link>
      <div>
        <p className="text-[14px] text-text-2">
          {type.title} · Objective{lab.objectiveKeys.length === 1 ? "" : "s"} {lab.objectiveKeys.join(", ")}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">{lab.title}</h1>
        {lab.instructions ? <p className="mt-1 text-[15px] text-text-2">{lab.instructions}</p> : null}
        {!type.computed && lab.reviewStatus !== "reviewed" ? (
          <p className="mt-2 text-[13px] text-text-3">The facts in this drill were drafted by AI and haven&apos;t been reviewed by a person yet.</p>
        ) : null}
      </div>
      <div className="-mt-1 flex justify-center">
        <StudyTracker kind="lab" objectiveKey={lab.objectiveKeys[0] ?? null} enabled={tracker.enabled} initialMinutes={tracker.minutesToday} />
      </div>
      <DrillRunner labKey={lab.key} labType={lab.labType} params={parsed.params} sizes={sizes} />
    </div>
  );
}
