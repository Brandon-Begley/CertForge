import { BookOpenText, Check, ChevronLeft, ChevronRight, CircleAlert, ListChecks, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deleteStudyActivity } from "@/app/(app)/study-actions";
import { LogStudyDialog } from "@/components/log-study-dialog";
import { ResourceList } from "@/components/resource-list";
import { StatusControl } from "@/components/status-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { formatMinutes } from "@/lib/utils";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function ObjectivePage({ params }: { params: Promise<{ key: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const key = decodeURIComponent((await params).key);
  const all = study.domains.flatMap((d) => d.objectives.map((o) => ({ ...o, domain: d })));
  const index = all.findIndex((o) => o.key === key);
  if (index === -1) notFound();
  const objective = all[index]!;
  const prev = all[index - 1];
  const next = all[index + 1];

  const [details, sessions, resourceRows, lessonRows, questionRows, terms] = await Promise.all([
    db().objective.findUnique({ where: { id: objective.id }, select: { summary: true, children: { where: { retiredAt: null }, orderBy: { sortOrder: "asc" }, select: { key: true, title: true } } } }),
    db().studyActivity.findMany({ where: { userId: user.id, objectiveId: objective.id }, orderBy: { occurredAt: "desc" }, take: 20 }),
    db().packResource.findMany({
      where: { packRowId: study.pack.id, retiredAt: null, objectives: { some: { objectiveId: objective.id } } },
      orderBy: { sortOrder: "asc" },
      include: {
        completions: { where: { enrollmentId: study.enrollment.id }, select: { id: true, verified: true } },
        watches: { where: { enrollmentId: study.enrollment.id }, select: { segments: true, durationSeconds: true } },
      },
    }),
    db().packLesson.findMany({
      where: { packRowId: study.pack.id, retiredAt: null, objectives: { some: { objectiveId: objective.id } } },
      orderBy: { sortOrder: "asc" },
      select: { key: true, title: true, estimatedMinutes: true, reviewStatus: true, origin: true, reads: { where: { enrollmentId: study.enrollment.id }, select: { id: true } } },
    }),
    db().packQuestion.findMany({
      where: { packRowId: study.pack.id, retiredAt: null, objectives: { some: { objectiveId: objective.id } } },
      select: { attempts: { where: { enrollmentId: study.enrollment.id }, orderBy: { answeredAt: "desc" }, take: 1, select: { correct: true } } },
    }),
    db().glossaryTerm.findMany({ where: { packRowId: study.pack.id, retiredAt: null, objectiveKeys: { has: objective.key } }, orderBy: { term: "asc" }, select: { key: true, term: true, aliases: true } }),
  ]);
  const questionsTried = questionRows.filter((q) => q.attempts.length > 0);
  const questionsRight = questionsTried.filter((q) => q.attempts[0]!.correct).length;
  const resources = resourceRows.map((r) => ({ id: r.id, title: r.title, provider: r.provider, url: r.url, format: r.format, cost: r.cost, estimatedMinutes: r.estimatedMinutes, done: r.completions.length > 0, verified: r.completions[0]?.verified ?? false, embedYoutubeId: r.embedYoutubeId, watchedPercent: watchedPercent(r.watches[0]) }));
  const resourcesDone = resources.filter((r) => r.done).length;
  const resourceMinutes = resources.reduce((n, r) => n + (r.estimatedMinutes ?? 0), 0);
  const totalMinutes = sessions.reduce((s, a) => s + a.minutes, 0);
  const options = all.map((o) => ({ id: o.id, key: o.key, title: o.title }));

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-text-3">
        <Link href="/learn" className="hover:text-text">
          Study
        </Link>{" "}
        / {objective.domain.key} {objective.domain.title}
      </nav>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-semibold tracking-tight md:text-3xl">
            <span className="tabular mr-2 text-text-3">{objective.key}</span>
            {objective.title}
          </h1>
          <p className="mt-1 text-sm text-text-2">
            {objective.domain.title} · {objective.domain.weight}% of the exam
          </p>
        </div>
        <LogStudyDialog objectives={options} defaultObjectiveId={objective.id} />
      </div>

      {!objective.verified ? (
        <Notice tone="warning" className="mb-4">
          This objective title has not been verified against the vendor&apos;s official objectives document.
        </Notice>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {lessonRows.length ? (
            <Panel>
              <PanelHeader title="Lesson" description="Start here: a written explanation of this objective." />
              <ul className="divide-y">
                {lessonRows.map((l) => (
                  <li key={l.key} className="flex items-center gap-3 px-5 py-3">
                    {l.reads.length ? (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-text" aria-label="Read">
                        <Check className="size-3.5" aria-hidden />
                      </span>
                    ) : (
                      <BookOpenText className="size-5 shrink-0 text-accent" aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link href={`/learn/${encodeURIComponent(objective.key)}/lessons/${encodeURIComponent(l.key)}`} className="font-medium text-text hover:underline">
                        {l.title}
                      </Link>
                      <p className="text-xs text-text-3">
                        {l.estimatedMinutes} min read{l.reads.length ? " · read" : ""}
                        {l.reviewStatus !== "reviewed" ? (
                          <span className="ml-2 inline-flex items-center gap-1 text-warning">
                            <CircleAlert className="size-3" aria-hidden /> {l.origin === "ai_generated" ? "AI-drafted, not reviewed" : "not reviewed"}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <Panel>
            <PanelHeader
              title="Videos and links"
              description={
                resources.length
                  ? `${resourcesDone} of ${resources.length} done${resourceMinutes ? ` · about ${formatMinutes(resourceMinutes)} in total` : ""}. ${resources.some((r) => r.embedYoutubeId) ? "Videos with “Watch here” play in the app and count themselves; other links open in a new tab, so tick them yourself." : "Links open in a new tab; tick each one when you've finished it."}`
                  : undefined
              }
            />
            {resources.length ? (
              <ResourceList items={resources} />
            ) : (
              <PanelBody>
                <EmptyState title="No study material for this objective yet">The installed pack doesn&apos;t link any resources here. Use the official exam objectives and your own materials for now.</EmptyState>
              </PanelBody>
            )}
          </Panel>

          {questionRows.length ? (
            <Panel>
              <PanelHeader
                title="Practice"
                description={
                  questionsTried.length
                    ? `${questionsTried.length} of ${questionRows.length} questions tried · ${questionsRight} right on the latest try`
                    : `${questionRows.length} questions with explanations`
                }
              />
              <PanelBody>
                <Button asChild variant="primary">
                  <Link href={`/practice?objective=${encodeURIComponent(objective.key)}`}>
                    <ListChecks /> {questionsTried.length ? "Keep practising" : "Practise this objective"}
                  </Link>
                </Button>
              </PanelBody>
            </Panel>
          ) : null}

          <Panel>
            <PanelHeader title="Your status" description="Self-reported learning progress. Marking an objective complete does not count as mastery." />
            <PanelBody className="flex flex-wrap items-center gap-3">
              <StatusControl objectiveId={objective.id} status={objective.status} />
              {objective.lastActivityAt ? <span className="text-xs text-text-3">Last activity {objective.lastActivityAt.toLocaleDateString("en-US", { timeZone: study.profile.timezone, month: "short", day: "numeric" })}</span> : null}
            </PanelBody>
          </Panel>

          {terms.length ? (
            <Panel>
              <PanelHeader title="Key terms" description={`${terms.length} glossary entries for this objective`} />
              <PanelBody>
                <ul className="flex flex-wrap gap-2">
                  {terms.map((t) => (
                    <li key={t.key}>
                      <Link href={`/glossary?q=${encodeURIComponent(t.term)}#${t.key}`} className="inline-flex min-h-9 items-center rounded-full bg-surface-2 px-3 text-sm hover:bg-surface-3" title={t.aliases[0]}>
                        {t.term}
                      </Link>
                    </li>
                  ))}
                </ul>
              </PanelBody>
            </Panel>
          ) : null}

          {details?.summary || (details?.children.length ?? 0) > 0 ? (
            <Panel>
              <PanelHeader title="About this objective" />
              <PanelBody>
                {details?.summary ? <p className="text-sm text-text-2">{details.summary}</p> : null}
                {details?.children.length ? (
                  <ul className="mt-2 flex flex-col gap-1 text-sm">
                    {details.children.map((c) => (
                      <li key={c.key}>
                        <span className="tabular mr-2 text-text-3">{c.key}</span>
                        {c.title}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </PanelBody>
            </Panel>
          ) : null}

          <Panel>
            <PanelHeader title="Study sessions" description={sessions.length ? `${formatMinutes(totalMinutes)} logged on this objective` : undefined} />
            {sessions.length === 0 ? (
              <PanelBody>
                <EmptyState title="No sessions for this objective yet">Time spent on this objectiveLog time after studying it; the objective moves to In progress automatically.apos;s lesson and practice is recorded here automatically. You can also log study done elsewhere.</EmptyState>
              </PanelBody>
            ) : (
              <ul className="divide-y">
                {sessions.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                    <span className="tabular w-16 shrink-0">{formatMinutes(s.minutes)}</span>
                    <Badge>{s.kind.replace("_", " ")}</Badge>
                    {s.source === "automatic" ? <Badge tone="accent">auto</Badge> : null}
                    <span className="min-w-0 flex-1 truncate text-text-2">{s.note}</span>
                    <time className="shrink-0 text-xs text-text-3" dateTime={s.occurredAt.toISOString()}>
                      {s.occurredAt.toLocaleDateString("en-US", { timeZone: study.profile.timezone, month: "short", day: "numeric" })}
                    </time>
                    <form action={deleteStudyActivity}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="rounded-sm p-1 text-text-3 hover:bg-surface-2 hover:text-danger" aria-label="Delete session">
                        <Trash2 className="size-3.5" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel className="h-fit">
          <PanelHeader title="How to study this" />
          <PanelBody className="flex flex-col gap-3 text-sm text-text-2">
            <ol className="flex list-decimal flex-col gap-1.5 pl-4">
              {lessonRows.length ? <li>Read the lesson.</li> : null}
              <li>Watch the videos here; they mark themselves watched once you have seen most of each.</li>
              {questionRows.length ? <li>Practise until you get most questions right.</li> : null}
              <li>Time on lessons and practice counts automatically; log anything you study elsewhere (books, labs).</li>
              <li>When it feels solid, set your status to Completed.</li>
            </ol>
          </PanelBody>
        </Panel>
      </div>

      <div className="mt-6 flex justify-between gap-3">
        {prev ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/learn/${encodeURIComponent(prev.key)}`}>
              <ChevronLeft aria-hidden /> {prev.key}
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/learn/${encodeURIComponent(next.key)}`}>
              {next.key} <ChevronRight aria-hidden />
            </Link>
          </Button>
        ) : null}
      </div>
    </>
  );
}

function watchedPercent(w: { segments: number[]; durationSeconds: number } | undefined): number {
  if (!w || w.durationSeconds <= 0) return 0;
  return Math.min(100, Math.floor((w.segments.length / Math.ceil(w.durationSeconds / 10)) * 100));
}
