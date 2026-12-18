import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";
import { PracticeSession } from "./practice-session";

export const metadata: Metadata = { title: "Practice" };
export const dynamic = "force-dynamic";

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ objective?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const counts = await db().questionObjective.groupBy({
    by: ["objectiveId"],
    where: { question: { packRowId: study.pack.id, retiredAt: null } },
    _count: { _all: true },
  });
  const byId = new Map(counts.map((c) => [c.objectiveId, c._count._all]));
  const objectives = study.domains.flatMap((d) => d.objectives.map((o) => ({ key: o.key, title: o.title, questions: byId.get(o.id) ?? 0 })));
  const requested = (await searchParams).objective ?? null;
  const initial = requested && objectives.some((o) => o.key === requested) ? requested : null;

  return (
    <>
      <PageHeader
        eyebrow="Practice"
        title="Check what you know"
        description="Answer a question, then read why each option is right or wrong. Questions you miss come back first next time, and your answers feed your readiness estimate."
      />
      <PracticeSession objectives={objectives} initialObjective={initial} />
    </>
  );
}
