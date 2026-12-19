import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, CirclePlay, CircleDashed, CircleDot, Clock, ListChecks, RotateCcw } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DOMAIN_TONES } from "@/components/cfx/art";
import { Card, formatDate, minutesLabel, Pill, Section } from "@/components/cfx/bits";
import { Notice } from "@/components/ui/notice";
import { ProgressLine, SegmentedGauge } from "@/components/cfx/gauge";
import { cn } from "@/lib/utils";
import { getDashboard } from "@/server/learner";
import { getCertificationDetail } from "@/server/study-data";
import { requireUser } from "@/server/session";
import { CertBadge } from "@/components/cert-badge";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "curriculum", label: "Curriculum" },
  { key: "practice", label: "Practice" },
  { key: "resources", label: "Resources" },
  { key: "progress", label: "Progress" },
] as const;
type Tab = (typeof TABS)[number]["key"];

type State = "completed" | "in_progress" | "not_started" | "needs_review";
const STATE = {
  completed: { label: "Completed", icon: Check, cls: "bg-success-soft text-success" },
  in_progress: { label: "In progress", icon: CircleDot, cls: "bg-[#16264d] text-accent" },
  not_started: { label: "Not started", icon: CircleDashed, cls: "bg-surface-2 text-text-3" },
  needs_review: { label: "Needs review", icon: RotateCcw, cls: "bg-warning-soft text-warning" },
} as const;

/** Practice below 60% on an objective flags it for review, whatever its status. */
const REVIEW_BELOW = 0.6;

export const dynamic = "force-dynamic";
export const metadata = { title: "Study" };

export default async function StudyPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const dash = await getDashboard(user.id);
  if (!dash) redirect("/certifications");
  const { study, readiness } = dash;
  const wanted = (await searchParams).tab;
  const tab: Tab = TABS.find((t) => t.key === wanted)?.key ?? "overview";
  const detail = await getCertificationDetail(study.pack.id, study.enrollment.id);
  const mastery = new Map(readiness.objectives.map((o) => [o.objectiveId, o.mastery]));
  const stateOf = (o: { key: string; status: string }): State => {
    const m = mastery.get(o.key);
    if (m !== null && m !== undefined && m < REVIEW_BELOW) return "needs_review";
    return o.status as State;
  };
  const completedShare = dash.learning.total ? dash.learning.completed / dash.learning.total : 0;
  const manifest = study.manifest;
  const focus = dash.continueObjective ?? dash.nextObjective;
  const unverified = study.domains.flatMap((d) => d.objectives).filter((o) => !o.verified).length;
  const general = detail.resources.filter((r) => r.objectives.length === 0);

  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-6">
      {/* Hero */}
      <div className="cfx-card overflow-hidden">
        <div className="grid gap-6 p-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-6 lg:grid-cols-[220px_minmax(0,1fr)_auto] lg:items-center">
          <div className="cfx-feature flex aspect-[4/3] items-center justify-center rounded-2xl p-4 sm:aspect-square">
            <CertBadge name={study.pack.name} vendor={study.pack.vendorName} code={study.pack.examCode} size="xl" />
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="brand">{study.pack.vendorName}</Pill>
              <Pill>{manifest.exam.code}</Pill>
              {manifest.exam.status === "current" ? <Pill tone="success">Current exam</Pill> : null}
            </div>
            <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[30px]">{study.pack.name}</h1>
            <div className="flex max-w-xl flex-col gap-1.5">
              <div className="flex justify-between text-[14px]">
                <span className="text-text-2">
                  {dash.learning.completed} of {dash.learning.total} objectives completed
                </span>
                <span className="tabular font-medium">{Math.round(completedShare * 100)}%</span>
              </div>
              <ProgressLine value={completedShare} label="Objectives completed" />
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-text-2">
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" aria-hidden="true" />
                {detail.lessonMinutesLeft ? `${minutesLabel(detail.lessonMinutesLeft)} of lessons left to read` : "All lessons read"}
              </span>
              <span>
                {detail.lessonsRead}/{detail.lessonCount} lessons read
              </span>
              {study.enrollment.targetExamDate ? <span>Exam {formatDate(study.enrollment.targetExamDate.toISOString().slice(0, 10))}</span> : null}
            </p>
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href={focus ? `/learn/${focus.key}` : "/learn"} className="cfx-btn cfx-btn-primary w-full sm:w-auto">
              Continue studying <ArrowRight />
            </Link>
          </div>
        </div>
        {/* Tabs */}
        <nav aria-label="Certification sections" className="cfx-scroll flex border-t border-border px-2 sm:px-4">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/learn?tab=${t.key}`}
              aria-current={tab === t.key ? "page" : undefined}
              className={cn(
                "relative flex min-h-12 shrink-0 items-center px-4 text-[15px] transition-colors",
                tab === t.key ? "font-medium text-accent after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-bright" : "text-text-2 hover:text-text",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      {tab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-6">
            {unverified > 0 ? (
              <Notice tone="warning" title="Objective titles not yet verified">
                {unverified} objective titles in this pack have not been checked against the vendor&apos;s official objectives document. Use the official document as the authority.
              </Notice>
            ) : null}
            {general.length ? (
              <Section title="Start here">
                <p className="-mt-1 text-[14px] text-text-2">Material that covers the whole exam. Each objective in the curriculum has the parts that go with it.</p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {general.map((r) => (
                    <li key={r.id}>
                      <ResourceCard r={r} />
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            <Section title="About this exam">
              <Card className="grid gap-4 sm:grid-cols-3">
                <Fact label="Questions" value={manifest.exam.maxQuestions ? `Up to ${manifest.exam.maxQuestions}` : "—"} />
                <Fact label="Time" value={manifest.exam.durationMinutes ? `${manifest.exam.durationMinutes} min` : "—"} />
                <Fact label="Exam code" value={`${manifest.exam.code}${manifest.exam.revision ? ` (${manifest.exam.revision})` : ""}`} />
              </Card>
            </Section>
            <Section title="Domains" action={{ href: "/learn?tab=curriculum", label: "Open curriculum" }}>
              <ul className="cfx-card divide-y divide-border">
                {dash.domainProgress.map((d, i) => (
                  <li key={d.key} className="flex items-center gap-4 px-5 py-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl text-[14px] font-semibold text-white" style={{ background: `linear-gradient(135deg, ${DOMAIN_TONES[i % 5]![0]}, ${DOMAIN_TONES[i % 5]![1]})` }}>
                      {d.key}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex justify-between gap-3 text-[15px]">
                        <span className="truncate font-medium">{d.title}</span>
                        <span className="shrink-0 text-text-2">{d.weight}%</span>
                      </span>
                      <ProgressLine value={d.total ? d.completed / d.total : 0} label={`${d.title}: objectives completed`} />
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col items-center gap-2 pt-6">
              <SegmentedGauge value={completedShare} label="Course completion" caption="Objectives you have marked done" />
            </Card>
            <Card className="flex flex-col items-center gap-2 pt-6">
              <SegmentedGauge value={readiness.score === null ? null : readiness.score / 100} label="Exam readiness" caption={readiness.status === "estimated" ? "Estimated from practice answers" : "Not enough evidence yet"} />
            </Card>
            <p className="text-[13px] leading-relaxed text-text-3">{manifest.disclaimer}</p>
          </div>
        </div>
      ) : null}

      {tab === "curriculum" ? (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-wrap gap-2 text-[13px]" aria-label="Status key">
            {(Object.keys(STATE) as State[]).map((s) => {
              const S = STATE[s];
              return (
                <li key={s} className="flex items-center gap-1.5 text-text-2">
                  <span className={cn("flex size-6 items-center justify-center rounded-full", S.cls)}>
                    <S.icon className="size-3.5" aria-hidden="true" />
                  </span>
                  {S.label}
                </li>
              );
            })}
          </ul>
          {study.domains.map((d, i) => {
            const done = d.objectives.filter((o) => o.status === "completed").length;
            return (
              <details key={d.id} id={`d-${d.key}`} className="cfx-card group overflow-hidden" open={i === 0 || d.objectives.some((o) => o.id === focus?.id)}>
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl text-[14px] font-semibold text-white" style={{ background: `linear-gradient(135deg, ${DOMAIN_TONES[i % 5]![0]}, ${DOMAIN_TONES[i % 5]![1]})` }}>
                    {d.key}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[16px] font-medium">{d.title}</span>
                    <span className="text-[13px] text-text-2">
                      {done}/{d.objectives.length} objectives done · {d.weight}% of the exam
                    </span>
                  </span>
                  <ChevronDown className="size-5 text-text-3 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <ul className="divide-y divide-border border-t border-border">
                  {d.objectives.map((o) => {
                    const st = STATE[stateOf(o)];
                    const info = detail.perObjective.get(o.key);
                    const lesson = info?.lessons[0];
                    return (
                      <li key={o.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                        <span className="flex min-w-0 flex-1 items-start gap-3">
                          <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full", st.cls)} title={st.label}>
                            <st.icon className="size-4" aria-hidden="true" />
                            <span className="sr-only">{st.label}</span>
                          </span>
                          <span className="flex min-w-0 flex-col gap-1">
                            <Link href={`/learn/${o.key}`} className="text-[15px] leading-snug hover:text-accent">
                              <span className="font-medium">{o.key}</span> {o.title}
                            </Link>
                            <span className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-text-2">
                              {lesson ? <span>{lesson.reads.length ? "Lesson read" : `${lesson.estimatedMinutes} min lesson`}</span> : null}
                              {info?.resources.length ? (
                                <span>
                                  {info.resources.filter((x) => x.completions.length).length}/{info.resources.length} watched
                                </span>
                              ) : null}
                              {!o.verified ? <span className="text-warning">Title unverified</span> : null}
                              {info?.questions ? (
                                <span>
                                  {info.tried}/{info.questions} questions tried
                                </span>
                              ) : null}
                            </span>
                          </span>
                        </span>
                        <span className="flex shrink-0 gap-2 pl-10 sm:pl-0">
                          {lesson ? (
                            <Link href={`/learn/${o.key}/lessons/${lesson.key}`} className="flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 text-[14px] hover:border-accent">
                              <BookOpen className="size-4" aria-hidden="true" /> Lesson
                            </Link>
                          ) : null}
                          {info?.questions ? (
                            <Link href={`/practice?objective=${o.key}`} className="flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 text-[14px] hover:border-accent">
                              <ListChecks className="size-4" aria-hidden="true" /> Practise
                            </Link>
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}
        </div>
      ) : null}

      {tab === "practice" ? (
        <div className="flex flex-col gap-5">
          <Card className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#16264d] text-accent">
              <ListChecks className="size-6" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="text-[16px] font-medium">Mixed practice set</p>
              <p className="text-[14px] text-text-2">10 questions from every objective, new ones first. Answers are checked when you finish.</p>
            </div>
            <Link href="/practice" className="cfx-btn cfx-btn-primary">
              Start a set
            </Link>
          </Card>
          <Section title="By objective">
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {study.domains.flatMap((d) =>
                d.objectives.map((o) => {
                  const info = detail.perObjective.get(o.key);
                  if (!info?.questions) return null;
                  return (
                    <li key={o.id}>
                      <Link href={`/practice?objective=${o.key}`} className="cfx-card flex h-full flex-col gap-3 p-4 transition-colors hover:border-accent">
                        <span className="line-clamp-2 text-[15px] leading-snug">
                          <span className="font-medium">{o.key}</span> {o.title}
                        </span>
                        <span className="mt-auto flex flex-col gap-1.5">
                          <ProgressLine value={info.tried / info.questions} label={`${o.key}: questions tried`} />
                          <span className="text-[13px] text-text-2">
                            {info.tried}/{info.questions} tried · {info.rightLatest} right on the latest try
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                }),
              )}
            </ul>
          </Section>
        </div>
      ) : null}

      {tab === "resources" ? (
        <div className="flex flex-col gap-3">
          <p className="text-[14px] text-text-2">Free and paid study material from other sites, checked by hand. Links open in a new tab.</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {detail.resources.map((r) => (
              <li key={r.id}>
                <ResourceCard r={r} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "progress" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {readiness.domains.map((d) => (
            <Card key={d.id} className="flex flex-col items-center gap-1 px-3 pt-5">
              <SegmentedGauge value={d.mastery} label={d.title} caption={d.mastery === null ? "Not assessed yet" : `${d.assessedObjectives}/${d.totalObjectives} objectives assessed`} segments={18} />
            </Card>
          ))}
          <p className="text-[13px] text-text-2 sm:col-span-2 lg:col-span-5">
            Domain mastery comes from your practice answers. <Link href="/progress" className="text-accent hover:text-accent-hover">See the full progress page</Link>.
          </p>
        </div>
      ) : null}
    </div>
  );
}

type Resource = Awaited<ReturnType<typeof getCertificationDetail>>["resources"][number];

function ResourceCard({ r }: { r: Resource }) {
  return (
    <a href={r.url} target="_blank" rel="noopener noreferrer" className="cfx-card flex h-full items-start gap-3 p-4 transition-colors hover:border-accent">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#241a45] text-violet-text">
        {r.format === "video" ? <CirclePlay className="size-5" aria-hidden="true" /> : <BookOpen className="size-5" aria-hidden="true" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-[15px] leading-snug font-medium">{r.title}</span>
        <span className="text-[13px] text-text-2">
          {[r.provider, r.estimatedMinutes ? `${r.estimatedMinutes} min` : null, r.cost, r.objectives.map((o) => o.objective.key).join(", ")].filter(Boolean).join(" · ")}
        </span>
      </span>
      {r.completions.length ? <Pill tone="success">Done</Pill> : <ArrowUpRight className="size-5 shrink-0 text-text-3" aria-label="Opens another site" />}
    </a>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[13px] text-text-2">{label}</p>
      <p className="text-[18px] font-semibold">{value}</p>
    </div>
  );
}
