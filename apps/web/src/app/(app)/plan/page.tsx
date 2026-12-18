import { buildStudyPlan, localDateKey, PRACTICE_MINUTES_PER_OBJECTIVE, type PlanObjective } from "@certforge/core";
import { BookOpen, RotateCcw, Timer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, minutesLabel } from "@/components/cfx/bits";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { getDashboard, learningOrder } from "@/server/learner";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Study plan" };
export const dynamic = "force-dynamic";

function weekLabel(start: string, end: string) {
  const f = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return start === end ? f(start) : `${f(start)} – ${f(end)}`;
}

export default async function PlanPage() {
  const user = await requireUser();
  const dash = await getDashboard(user.id);
  if (!dash) redirect("/certifications");
  const { study, readiness } = dash;
  const today = localDateKey(new Date(), study.profile.timezone);
  const examDate = study.enrollment.targetExamDate?.toISOString().slice(0, 10) ?? null;

  // Minutes of material per objective: lessons plus linked resources not yet finished.
  const [lessons, resources, ordered] = await Promise.all([
    db().packLesson.findMany({
      where: { packRowId: study.pack.id, retiredAt: null },
      select: { estimatedMinutes: true, objectives: { select: { objectiveId: true } }, reads: { where: { enrollmentId: study.enrollment.id }, select: { id: true } } },
    }),
    db().packResource.findMany({
      where: { packRowId: study.pack.id, retiredAt: null },
      select: { estimatedMinutes: true, objectives: { select: { objectiveId: true } }, completions: { where: { enrollmentId: study.enrollment.id }, select: { id: true } } },
    }),
    learningOrder(study),
  ]);
  const material = new Map<string, number>();
  for (const l of lessons) if (!l.reads.length) for (const o of l.objectives) material.set(o.objectiveId, (material.get(o.objectiveId) ?? 0) + l.estimatedMinutes);
  for (const r of resources) if (!r.completions.length && r.estimatedMinutes) for (const o of r.objectives) material.set(o.objectiveId, (material.get(o.objectiveId) ?? 0) + r.estimatedMinutes);

  const domainOf = new Map(study.domains.flatMap((d) => d.objectives.map((o) => [o.key, d] as const)));
  const mastery = new Map(readiness.objectives.map((o) => [o.objectiveId, o.mastery]));
  const objectives: PlanObjective[] = ordered.map((o) => ({
    key: o.key,
    title: o.title,
    domainKey: domainOf.get(o.key)?.key ?? "",
    domainWeight: domainOf.get(o.key)?.weight ?? 0,
    status: o.status,
    mastery: mastery.get(o.key) ?? null,
    materialMinutes: material.get(o.id) ?? 0,
  }));
  const plan = buildStudyPlan({ today, examDate, studyDays: study.profile.studyDays, dailyMinutes: study.profile.dailyStudyMinutes, objectives });

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6">
      <div>
        <p className="text-[14px] text-text-2">
          {study.pack.name} {study.pack.examCode}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Your study plan</h1>
        <p className="mt-1 text-[15px] text-text-2">
          Built from {examDate ? "your exam date" : "your weekly study time"}, your progress and the objectives your practice shows are weak. It updates as you study.
        </p>
      </div>

      <Card className="flex flex-col gap-2">
        {plan.mode === "past" ? (
          <p className="text-[15px]">
            Your exam date has passed.{" "}
            <Link href="/settings#study-preferences" className="text-accent">
              Set a new date
            </Link>{" "}
            to plan towards it.
          </p>
        ) : (
          <>
            <p className="text-[15px]">
              <strong>{plan.objectivesLeft}</strong> objective{plan.objectivesLeft === 1 ? "" : "s"} left to learn, about <strong>{minutesLabel(plan.minutesNeeded)}</strong> of material and practice
              {plan.mode === "dated" && plan.minutesAvailable !== null ? (
                <>
                  ; you have about <strong>{minutesLabel(plan.minutesAvailable)}</strong> of study time before the exam.
                </>
              ) : (
                "."
              )}
            </p>
            {plan.onTrack === false ? (
              <p className="text-[14px] text-warning" role="status">
                That&apos;s more than your study time allows. Add study days or minutes, or move the exam date, in{" "}
                <Link href="/settings#study-preferences" className="underline">
                  Settings
                </Link>
                .
              </p>
            ) : plan.onTrack ? (
              <p className="text-[14px] text-success" role="status">
                You have enough time if you keep to your schedule.
              </p>
            ) : (
              <p className="text-[14px] text-text-2">
                {examDate ? "Set a daily study goal" : "Set an exam date"} in{" "}
                <Link href="/settings#study-preferences" className="text-accent">
                  Settings
                </Link>{" "}
                to {examDate ? "check whether you're on track" : "plan right up to the exam"}.
              </p>
            )}
            <p className="text-[13px] text-text-3">Estimates: each objective&apos;s lessons and unfinished videos, plus {PRACTICE_MINUTES_PER_OBJECTIVE} minutes of practice.</p>
          </>
        )}
      </Card>

      {plan.weeks.map((w, i) => (
        <section key={w.start} aria-labelledby={`wk-${i}`} className="flex flex-col gap-2">
          <h2 id={`wk-${i}`} className="flex items-baseline gap-2 text-[17px] font-semibold">
            {i === 0 ? "This week" : `Week ${i + 1}`}
            <span className="text-[14px] font-normal text-text-2">
              {weekLabel(w.start, w.end)} · {w.studyDays} study day{w.studyDays === 1 ? "" : "s"}
            </span>
          </h2>
          {w.items.length ? (
            <ul className="cfx-card divide-y divide-border overflow-hidden">
              {w.items.map((item, j) => {
                const Icon = item.kind === "learn" ? BookOpen : item.kind === "review" ? RotateCcw : Timer;
                const href = item.kind === "mock" ? "/practice?mode=mock" : item.kind === "review" ? `/practice?objective=${encodeURIComponent(item.key)}` : `/learn/${item.key}`;
                return (
                  <li key={j}>
                    <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", item.kind === "review" ? "bg-warning-soft text-warning" : item.kind === "mock" ? "bg-brand text-white" : "bg-[#16264d] text-accent")}>
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[15px] font-medium">
                          {item.kind === "learn" ? `Learn ${item.key} ${item.title}` : item.kind === "review" ? `Review ${item.key} ${item.title}` : item.title}
                        </span>
                        <span className="text-[13px] text-text-2">
                          {item.kind === "learn"
                            ? `About ${minutesLabel(item.minutes)}`
                            : item.kind === "review"
                              ? `Practice shows ${Math.round(item.mastery * 100)}% mastery`
                              : item.reason}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-text-2">{w.studyDays ? "Nothing new: use this week to catch up or review." : "No study days this week."}</p>
          )}
        </section>
      ))}
    </div>
  );
}
