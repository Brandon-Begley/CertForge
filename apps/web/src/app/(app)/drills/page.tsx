import { LAB_TYPES, isLabType } from "@certforge/drills";
import { ArrowRight, Calculator, ListOrdered, Network, Router, ShieldCheck, Sparkles, SquareTerminal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StudyTracker } from "@/components/study-tracker";
import { db } from "@/server/db";
import { getActiveStudy, getTrackerState } from "@/server/learner";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Drills" };
export const dynamic = "force-dynamic";

export default async function DrillsPage() {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");

  const [labs, rounds, tracker] = await Promise.all([
    db().lab.findMany({ where: { packRowId: study.pack.id, retiredAt: null }, orderBy: { sortOrder: "asc" } }),
    db().labRound.findMany({
      where: { enrollmentId: study.enrollment.id },
      orderBy: { finishedAt: "desc" },
      take: 500,
      select: { labId: true, correct: true, total: true },
    }),
    getTrackerState(study),
  ]);
  const byLab = new Map<string, { last: { correct: number; total: number }; count: number; best: number }>();
  for (const r of rounds) {
    const s = byLab.get(r.labId);
    const pct = r.correct / r.total;
    if (!s) byLab.set(r.labId, { last: r, count: 1, best: pct });
    else {
      s.count++;
      s.best = Math.max(s.best, pct);
    }
  }
  const usable = labs.filter((l) => isLabType(l.labType));
  const drafts = usable.filter((l) => !LAB_TYPES[l.labType as keyof typeof LAB_TYPES].computed && l.reviewStatus !== "reviewed").length;

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-6">
      <div>
        <p className="text-[14px] text-text-2">
          {study.pack.name} {study.pack.examCode}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Drills</h1>
        <p className="mt-1 text-[15px] text-text-2">
          Short, repeatable rounds on the topics people find hardest to memorise or calculate. Every answer is checked instantly with the working shown.
        </p>
      </div>
      <div className="-mt-2 flex justify-center">
        <StudyTracker kind="lab" objectiveKey={null} enabled={tracker.enabled} initialMinutes={tracker.minutesToday} />
      </div>

      {usable.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-[15px] text-text-2">This certification pack has no drills yet.</div>
      ) : (
        <ul className="flex flex-col gap-3">
          {usable.map((l) => {
            const type = LAB_TYPES[l.labType as keyof typeof LAB_TYPES];
            const s = byLab.get(l.id);
            const Icon = l.labType === "network-diagram" ? Network : l.labType === "cli-output" ? SquareTerminal : l.labType === "ios-output" ? Router : l.labType === "firewall-rules" ? ShieldCheck : type.computed ? Calculator : l.labType === "sequence" ? ListOrdered : Sparkles;
            return (
              <li key={l.id}>
                <Link
                  href={`/drills/${encodeURIComponent(l.key)}`}
                  className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent sm:p-5"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#16264d] text-[#a9c3ff]">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-[16px] font-medium">{l.title}</span>
                    {l.instructions ? <span className="text-[14px] text-text-2">{l.instructions}</span> : null}
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-3">
                      <span>Objective{l.objectiveKeys.length === 1 ? "" : "s"} {l.objectiveKeys.join(", ")}</span>
                      <span>{type.computed ? "Answers calculated" : l.reviewStatus === "reviewed" ? "Reviewed" : "AI-drafted, not reviewed"}</span>
                      {s ? (
                        <span className="text-text-2">
                          Last round {s.last.correct}/{s.last.total} · best {Math.round(s.best * 100)}% · {s.count} round{s.count === 1 ? "" : "s"}
                        </span>
                      ) : (
                        <span>Not tried yet</span>
                      )}
                    </span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-text-3 transition-colors group-hover:text-accent" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {drafts > 0 ? (
        <p className="text-[13px] text-text-3">
          {drafts} fact drill{drafts === 1 ? " was" : "s were"} drafted by AI and {drafts === 1 ? "hasn't" : "haven't"} been reviewed by a person yet. Calculated drills (subnetting, conversions, IPv6) work their answers out, so there is nothing to review.
        </p>
      ) : null}
    </div>
  );
}
