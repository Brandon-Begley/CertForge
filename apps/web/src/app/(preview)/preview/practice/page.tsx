import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";
import { PracticeSet, type SetObjective } from "./practice-set";

export default async function PracticePreview({ searchParams }: { searchParams: Promise<{ objective?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const counts = await db().questionObjective.groupBy({
    by: ["objectiveId"],
    where: { question: { packRowId: study.pack.id, retiredAt: null } },
    _count: { _all: true },
  });
  const countBy = new Map(counts.map((c) => [c.objectiveId, c._count._all]));
  const objectives: SetObjective[] = study.domains.flatMap((d) =>
    d.objectives.map((o) => ({ key: o.key, title: o.title, domainKey: d.key, domainTitle: d.title, questions: countBy.get(o.id) ?? 0 })),
  );
  const wanted = (await searchParams).objective ?? null;
  const initial = objectives.some((o) => o.key === wanted && o.questions > 0) ? wanted : null;
  return <PracticeSet objectives={objectives} initialObjective={initial} certification={`${study.pack.name} ${study.pack.examCode}`} />;
}
