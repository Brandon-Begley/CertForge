import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { PageHeader, Panel, PanelHeader } from "@/components/ui/panel";
import { ResourceList } from "@/components/resource-list";
import { StatusIcon } from "@/components/status-control";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Study" };

export default async function LearnPage() {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const all = study.domains.flatMap((d) => d.objectives);
  const completed = all.filter((o) => o.status === "completed").length;
  const unverified = all.filter((o) => !o.verified).length;
  const rows = await db().packResource.findMany({
    where: { packRowId: study.pack.id, retiredAt: null },
    orderBy: { sortOrder: "asc" },
    select: { id: true, title: true, provider: true, url: true, format: true, cost: true, estimatedMinutes: true, objectives: { select: { objectiveId: true } }, completions: { where: { enrollmentId: study.enrollment.id }, select: { id: true } } },
  });
  const general = rows.filter((r) => r.objectives.length === 0).map((r) => ({ ...r, done: r.completions.length > 0 }));
  const perObjective = new Map<string, { total: number; done: number }>();
  for (const r of rows)
    for (const { objectiveId } of r.objectives) {
      const c = perObjective.get(objectiveId) ?? { total: 0, done: 0 };
      c.total++;
      if (r.completions.length) c.done++;
      perObjective.set(objectiveId, c);
    }

  return (
    <>
      <PageHeader eyebrow="Study" title="Your objectives" description={`${study.pack.name} ${study.pack.examCode} · ${completed} of ${all.length} objectives complete`} />
      {unverified > 0 ? (
        <Notice tone="warning" className="mb-4" title="Objective titles not yet verified">
          {unverified} objective titles in this pack have not been checked against the vendor&apos;s official objectives document. Use the official document as the authority.
        </Notice>
      ) : null}
      <div className="flex flex-col gap-4">
        {general.length ? (
          <Panel>
            <PanelHeader title="Start here" description="Material that covers the whole exam. Pick an objective below for the parts that go with it." />
            <ResourceList items={general} />
          </Panel>
        ) : null}
        {study.domains.map((d) => {
          const done = d.objectives.filter((o) => o.status === "completed").length;
          return (
            <Panel key={d.id}>
              <PanelHeader
                title={
                  <span>
                    <span className="tabular mr-2 text-text-3">{d.key}</span>
                    {d.title}
                  </span>
                }
                actions={
                  <span className="tabular text-xs text-text-2">
                    {d.weight}% of exam · {done}/{d.objectives.length}
                  </span>
                }
              />
              <ul className="divide-y">
                {d.objectives.map((o) => (
                  <li key={o.id}>
                    <Link href={`/learn/${encodeURIComponent(o.key)}`} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-surface-2">
                      <StatusIcon status={o.status} />
                      <span className="tabular w-8 shrink-0 text-text-3">{o.key}</span>
                      <span className="min-w-0 flex-1">{o.title}</span>
                      {perObjective.get(o.id) ? (
                        <span className="tabular hidden shrink-0 text-xs text-text-3 sm:inline" title="Study material done">
                          {perObjective.get(o.id)!.done}/{perObjective.get(o.id)!.total} watched
                        </span>
                      ) : null}
                      {!o.verified ? <Badge tone="warning" className="hidden sm:inline-flex">unverified</Badge> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
