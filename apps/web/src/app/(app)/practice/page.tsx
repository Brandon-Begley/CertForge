import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { StudyTracker } from "@/components/study-tracker";
import { getActiveStudy, getTrackerState } from "@/server/learner";
import { requireUser } from "@/server/session";
import { PracticeSession } from "./practice-session";
import { PracticeSet, type MockOptions, type SetObjective } from "./practice-set";
import { mockSizes } from "@/server/mock";

export const metadata: Metadata = { title: "Practice" };
export const dynamic = "force-dynamic";

/** Three ways to practise: a set graded at the end (default), one question at a time with instant feedback, or a timed mock exam. */
export default async function PracticePage({ searchParams }: { searchParams: Promise<{ objective?: string; domain?: string; mode?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const counts = await db().questionObjective.groupBy({
    by: ["objectiveId"],
    where: { question: { packRowId: study.pack.id, retiredAt: null } },
    _count: { _all: true },
  });
  const byId = new Map(counts.map((c) => [c.objectiveId, c._count._all]));
  const objectives: SetObjective[] = study.domains.flatMap((d) =>
    d.objectives.map((o) => ({ key: o.key, title: o.title, domainKey: d.key, domainTitle: d.title, questions: byId.get(o.id) ?? 0 })),
  );
  const [params, tracker] = await Promise.all([searchParams, getTrackerState(study)]);
  const requested = params.objective ?? null;
  const initial = requested && objectives.some((o) => o.key === requested && o.questions > 0) ? requested : null;
  const domainScope = params.domain && objectives.some((o) => o.domainKey === params.domain && o.questions > 0) ? `d:${params.domain}` : null;
  const quick = params.mode === "quick";
  const isMock = params.mode === "mock";
  let mock: MockOptions | undefined;
  if (isMock) {
    const poolSize = await db().packQuestion.count({ where: { packRowId: study.pack.id, retiredAt: null } });
    const open = await db().mockExam.findFirst({
      where: { enrollmentId: study.enrollment.id, submittedAt: null, deadlineAt: { gt: new Date() } },
      orderBy: { startedAt: "desc" },
      select: { deadlineAt: true },
    });
    mock = { sizes: mockSizes(study, poolSize), resumable: open ? Math.ceil((open.deadlineAt.getTime() - Date.now()) / 1000) : null };
  }
  const keep = initial ? `objective=${encodeURIComponent(initial)}` : "";

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Practice mode" className="mx-auto flex w-full max-w-[760px] gap-1 rounded-full bg-surface p-1">
        {[
          { href: `/practice${keep ? `?${keep}` : ""}`, label: "Practice set", on: !quick && !isMock },
          { href: `/practice?mode=quick${keep ? `&${keep}` : ""}`, label: "Quick practice", on: quick },
          { href: "/practice?mode=mock", label: "Mock exam", on: isMock },
          { href: "/flashcards", label: "Flashcards", on: false },
          { href: "/drills", label: "Drills", on: false },
        ].map((m) => (
          <Link
            key={m.label}
            href={m.href}
            aria-current={m.on ? "page" : undefined}
            className={cn("flex min-h-10 flex-1 items-center justify-center rounded-full px-1 text-center text-[13px] leading-tight transition-colors sm:text-[14px]", m.on ? "bg-brand font-medium text-white" : "text-text-2 hover:text-text")}
          >
            {m.label}
          </Link>
        ))}
      </nav>
      <div className="mx-auto -mt-3 flex w-full max-w-[760px] flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <StudyTracker kind="practice" objectiveKey={initial} enabled={tracker.enabled} initialMinutes={tracker.minutesToday} />
        <Link href="/practice/history" className="text-[14px] text-accent">
          Practice history
        </Link>
      </div>
      {quick ? (
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
          <div>
            <p className="text-[14px] text-text-2">
              {study.pack.name} {study.pack.examCode}
            </p>
            <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Check what you know</h1>
            <p className="mt-1 text-[15px] text-text-2">
              Answer a question, then read why each option is right or wrong. Questions you miss come back first next time, and your answers feed your readiness estimate.
            </p>
          </div>
          <PracticeSession objectives={objectives.map(({ key, title, questions }) => ({ key, title, questions }))} initialObjective={initial} />
        </div>
      ) : isMock ? (
        <PracticeSet key="mock" objectives={objectives} initialObjective={null} certification={`${study.pack.name} ${study.pack.examCode}`} mock={mock} />
      ) : (
        <PracticeSet objectives={objectives} initialObjective={initial ?? domainScope} certification={`${study.pack.name} ${study.pack.examCode}`} />
      )}
    </div>
  );
}
