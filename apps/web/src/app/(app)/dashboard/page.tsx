import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Check, CirclePlay, Clock, Layers, ListChecks, NotebookPen, Search } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DomainThumb, NetworkArt } from "@/components/cfx/art";
import { Card, firstName, formatDate, greeting, minutesLabel, Section } from "@/components/cfx/bits";
import { ProgressLine, SegmentedGauge } from "@/components/cfx/gauge";
import { ActivityHeatmap } from "@/components/cfx/heatmap";
import { LogStudyDialog } from "@/components/log-study-dialog";
import { Notice } from "@/components/ui/notice";
import { getHome } from "@/server/study-data";
import { requireUser } from "@/server/session";
import { CertBadge } from "@/components/cert-badge";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PLAN_ICON = { lesson: BookOpen, resource: CirclePlay, practice: ListChecks, flashcards: Layers } as const;

export const dynamic = "force-dynamic";
export const metadata = { title: "Home" };

export default async function HomePage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const [home, { denied }] = await Promise.all([getHome(user.id), searchParams]);
  if (!home) redirect("/certifications");
  const { dash, focus } = home;
  const { study, readiness } = dash;
  const tz = study.profile.timezone;
  const completedShare = dash.learning.total ? dash.learning.completed / dash.learning.total : 0;
  const name = firstName(user.name);
  const examDate = study.enrollment.targetExamDate;

  const continueHref = focus && home.focusLesson && !home.focusLesson.read ? `/learn/${focus.key}/lessons/${home.focusLesson.key}` : focus ? `/learn/${focus.key}` : "/learn";
  const weakest = readiness.domains.filter((d) => d.mastery !== null).sort((a, b) => a.mastery! - b.mastery!).slice(0, 3);

  const quick = [
    { href: continueHref, label: "Read lesson", icon: BookOpen },
    { href: "/practice", label: "Practice set", icon: ListChecks },
    { href: "/learn?tab=resources", label: "Videos", icon: CirclePlay },
    { href: "/plan", label: "Study plan", icon: CalendarDays },
  ];
  const objectiveOptions = study.domains.flatMap((d) => d.objectives.map((o) => ({ id: o.id, key: o.key, title: o.title })));

  return (
    <div className="cfx-glow">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-10">
        {/* Primary learning area */}
        <div className="flex min-w-0 flex-col gap-8">
          {denied ? <Notice tone="warning">You do not have access to that page.</Notice> : null}
          {/* Greeting. On mobile this is the page header. */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Link href="/settings" aria-label="Profile and settings" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet text-[18px] font-semibold text-white lg:hidden">
                {name.charAt(0).toUpperCase()}
              </Link>
              <div className="min-w-0">
                <p className="text-[14px] text-text-2">
                  {greeting(tz)}, {name}
                </p>
                <h1 className="text-[22px] leading-tight font-semibold tracking-tight text-balance lg:text-[30px]">
                  {dash.daysUntilExam !== null && dash.daysUntilExam >= 0 ? (
                    <>
                      {dash.daysUntilExam} days to your {study.pack.name} exam
                    </>
                  ) : (
                    <>Studying {study.pack.name}</>
                  )}
                </h1>
              </div>
            </div>
            <form action="/search" role="search" className="flex h-12 items-center gap-2 rounded-full border border-border bg-surface px-4 focus-within:border-accent lg:hidden">
              <Search className="size-5 text-text-3" aria-hidden="true" />
              <label htmlFor="m-search" className="sr-only">
                Search objectives, lessons and resources
              </label>
              <input id="m-search" name="q" placeholder="Search objectives, lessons, resources" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-text-3" />
            </form>
          </div>

          {/* Featured: the active certification and the next study session. */}
          <div className="cfx-stack">
            <div className="cfx-feature grid gap-4 p-6 sm:grid-cols-[minmax(0,1fr)_220px] sm:p-8">
              <div className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2 text-[13px] text-white">
                  <CertBadge name={study.pack.name} vendor={study.pack.vendorName} code={study.pack.examCode} size="sm" />
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white">
                    {study.pack.name}
                  </span>
                  <span>{study.pack.examCode}</span>
                </div>
                <div>
                  <p className="text-[14px] text-white">{home.focusIsContinue ? "Continue where you left off" : study.profile.experienceLevel === "new_to_it" ? "Start here (foundations-first order)" : "Up next"}</p>
                  <h2 className="mt-1 text-[22px] leading-tight font-semibold sm:text-[26px]">
                    {focus ? `${focus.key} ${focus.title.replace(/\.$/, "")}` : "Choose an objective"}
                  </h2>
                  {home.focusDomainTitle ? <p className="mt-1 text-[14px] text-white">{home.focusDomainTitle}</p> : null}
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-white">
                  {home.focusLesson ? (
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-4" aria-hidden="true" />
                      {home.focusLesson.read ? "Lesson read" : `${home.focusLesson.minutes} min lesson`}
                    </span>
                  ) : null}
                  <span>
                    {dash.learning.completed} of {dash.learning.total} objectives done
                  </span>
                </div>
                <div className="flex max-w-md flex-col gap-1.5">
                  <ProgressLine value={completedShare} label="Objectives completed" tone="light" />
                  <span className="text-[13px] text-white">{Math.round(completedShare * 100)}% of objectives completed</span>
                </div>
                <div className="pt-1">
                  <Link href={continueHref} className="cfx-btn cfx-btn-light">
                    Continue studying <ArrowRight />
                  </Link>
                </div>
              </div>
              <NetworkArt className="hidden w-full self-center sm:block" />
            </div>
          </div>

          {/* Quick actions */}
          <nav aria-label="Quick actions" className="cfx-scroll -mx-4 flex gap-2 px-4 pb-1 sm:mx-0 sm:px-0">
            {quick.map((q) => (
              <Link key={q.label} href={q.href} className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-[14px] hover:border-accent">
                <q.icon className="size-[18px] text-accent" aria-hidden="true" />
                {q.label}
              </Link>
            ))}
            <LogStudyDialog
              objectives={objectiveOptions}
              {...(focus ? { defaultObjectiveId: focus.id } : {})}
              trigger={
                <button type="button" className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-[14px] hover:border-accent">
                  <NotebookPen className="size-[18px] text-accent" aria-hidden="true" />
                  Log study time
                </button>
              }
            />
          </nav>

          <Section title="Today's study plan" action={{ href: "/plan", label: "Week-by-week plan" }}>
            {home.plan.length ? (
              <ol className="cfx-card divide-y divide-border overflow-hidden">
                {home.plan.map((p, i) => {
                  const Icon = PLAN_ICON[p.kind];
                  const inner = (
                    <>
                      <span className={p.done ? "flex size-10 shrink-0 items-center justify-center rounded-full bg-success-soft text-success" : "flex size-10 shrink-0 items-center justify-center rounded-full bg-[#16264d] text-accent"}>
                        {p.done ? <Check className="size-5" aria-label="Done" /> : <Icon className="size-5" aria-hidden="true" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={p.done ? "truncate text-[15px] text-text-2 line-through" : "truncate text-[15px] font-medium"}>{p.title}</span>
                        <span className="text-[13px] text-text-2">{p.detail}</span>
                      </span>
                      <span className="hidden text-[13px] text-text-3 sm:inline">Step {i + 1}</span>
                      {p.external ? <ArrowUpRight className="size-5 text-text-3" aria-label="Opens another site" /> : <ArrowRight className="size-5 text-text-3" aria-hidden="true" />}
                    </>
                  );
                  return (
                    <li key={p.kind}>
                      {p.external ? (
                        <a href={p.href} target="_blank" rel="noopener noreferrer" className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2 sm:px-5">
                          {inner}
                        </a>
                      ) : (
                        <Link href={p.href} className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2 sm:px-5">
                          {inner}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <Card>
                <p className="text-text-2">Nothing planned: this objective has no lesson, links or questions yet.</p>
              </Card>
            )}
          </Section>

          <Section title="Continue learning" action={{ href: "/learn?tab=curriculum", label: "All domains" }}>
            <ul className="cfx-scroll -mx-4 flex gap-4 px-4 pb-2 sm:mx-0 sm:px-0 xl:grid xl:grid-cols-3 xl:overflow-visible xl:pb-0">
              {dash.domainProgress.map((d, i) => {
                const share = d.total ? d.completed / d.total : 0;
                return (
                  <li key={d.key} className="w-[248px] shrink-0 xl:w-auto">
                    <Link href={`/learn?tab=curriculum#d-${d.key}`} className="cfx-card flex h-full flex-col overflow-hidden transition-colors hover:border-accent">
                      <DomainThumb index={i} code={d.key} className="h-24 w-full" />
                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div>
                          <p className="text-[16px] leading-snug font-medium">{d.title}</p>
                          <p className="mt-0.5 text-[13px] text-text-2">{d.weight}% of the exam</p>
                        </div>
                        <div className="mt-auto flex flex-col gap-1.5">
                          <ProgressLine value={share} label={`${d.title}: objectives completed`} />
                          <span className="text-[13px] text-text-2">
                            {d.completed}/{d.total} done{d.inProgress ? ` · ${d.inProgress} in progress` : ""}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Section>

          {home.resources.length ? (
            <Section title="Recommended for this domain" action={{ href: "/learn?tab=resources", label: "All resources" }}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {home.resources.map((r) => (
                  <li key={r.id}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="cfx-card flex h-full items-start gap-3 p-4 transition-colors hover:border-accent">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#241a45] text-violet-text">
                        {r.format === "video" ? <CirclePlay className="size-5" aria-hidden="true" /> : <BookOpen className="size-5" aria-hidden="true" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="line-clamp-2 text-[15px] leading-snug font-medium">{r.title}</span>
                        <span className="text-[13px] text-text-2">
                          {[r.provider, r.minutes ? `${r.minutes} min` : null, r.objectiveKey ? `Objective ${r.objectiveKey}` : null].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <ArrowUpRight className="size-5 shrink-0 text-text-3" aria-label="Opens another site" />
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          <Section title="Recent activity">
            {home.recent.length ? (
              <ul className="cfx-card divide-y divide-border">
                {home.recent.map((r, i) => (
                  <li key={i} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                    <span className={r.kind === "practice" ? "flex size-9 shrink-0 items-center justify-center rounded-full bg-[#241a45] text-violet-text" : "flex size-9 shrink-0 items-center justify-center rounded-full bg-[#16264d] text-accent"}>
                      {r.kind === "practice" ? <ListChecks className="size-[18px]" aria-hidden="true" /> : <NotebookPen className="size-[18px]" aria-hidden="true" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px]">{r.title}</span>
                      <span className="text-[13px] text-text-2">{r.detail}</span>
                    </span>
                    <time className="shrink-0 text-[13px] text-text-3" dateTime={r.at.toISOString()}>
                      {r.at.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: tz })}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <Card>
                <p className="text-text-2">Nothing yet. Read a lesson or answer a few questions and it will show up here.</p>
              </Card>
            )}
          </Section>
        </div>

        {/* Supporting column */}
        <aside className="flex flex-col gap-5" aria-label="Readiness and schedule">
          <Card className="flex flex-col items-center gap-3 pt-6">
            <SegmentedGauge
              value={readiness.score === null ? null : readiness.score / 100}
              label="Exam readiness"
              caption={readiness.status === "estimated" ? `${readiness.level.replace(/_/g, " ")} · ${readiness.confidence} confidence` : "Not enough evidence yet"}
            />
            <p className="text-center text-[13px] leading-relaxed text-text-2">
              {readiness.status === "estimated" ? "From your practice answers, weighted by the exam's domains." : readiness.reasons[0]}
            </p>
            <Link href="/progress" className="text-[14px] font-medium text-accent hover:text-accent-hover">
              How this is worked out
            </Link>
          </Card>

          <Card className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#16264d] text-accent">
              <CalendarDays className="size-6" aria-hidden="true" />
            </span>
            {examDate ? (
              <div className="min-w-0">
                <p className="text-[13px] text-text-2">Exam day · {formatDate(examDate.toISOString().slice(0, 10), { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</p>
                <p className="text-[20px] font-semibold">
                  {dash.daysUntilExam !== null && dash.daysUntilExam >= 0 ? `${dash.daysUntilExam} days to go` : "Exam date has passed"}
                </p>
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-[15px] font-medium">No exam date yet</p>
                <Link href="/settings" className="text-[14px] text-accent hover:text-accent-hover">
                  Set your exam date
                </Link>
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-[16px] font-semibold">Study activity</h2>
            <ActivityHeatmap days={home.daily} views={["week", "month"]} initial="month" />
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-[16px] font-semibold">Weakest domains</h2>
            {weakest.length ? (
              <ul className="flex flex-col gap-3">
                {weakest.map((d) => (
                  <li key={d.id} className="flex flex-col gap-1.5">
                    <span className="flex justify-between gap-2 text-[14px]">
                      <span className="truncate">{d.title}</span>
                      <span className="tabular text-text-2">{Math.round(d.mastery! * 100)}%</span>
                    </span>
                    <ProgressLine value={d.mastery!} label={`${d.title} mastery`} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-text-2">Answer practice questions across the domains and the weakest ones will show here.</p>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-[16px] font-semibold">Your schedule</h2>
            <div className="flex gap-1.5" aria-label="Study days">
              {DAY_NAMES.map((d, i) => {
                const on = study.profile.studyDays.length === 0 || study.profile.studyDays.includes(i);
                return (
                  <span key={d} className={on ? "flex h-9 flex-1 items-center justify-center rounded-lg bg-[#16264d] text-[12px] font-medium text-[#a9c3ff]" : "flex h-9 flex-1 items-center justify-center rounded-lg bg-surface-2 text-[12px] text-text-3"}>
                    <span aria-hidden="true">{d.charAt(0)}</span>
                    <span className="sr-only">
                      {d} {on ? "study day" : "rest day"}
                    </span>
                  </span>
                );
              })}
            </div>
            <p className="text-[14px] text-text-2">
              {dash.dailyGoal ? (
                <>
                  Today: {minutesLabel(dash.minutesToday)} of {minutesLabel(dash.dailyGoal)} logged
                  {dash.isStudyDay ? "" : " (rest day)"}
                </>
              ) : (
                <>No daily goal set.</>
              )}{" "}
              {dash.streak.current > 0 ? `· ${dash.streak.current}-day streak` : null}
            </p>
            <Link href="/settings" className="text-[14px] font-medium text-accent hover:text-accent-hover">
              Change schedule
            </Link>
          </Card>

        </aside>
      </div>
    </div>
  );
}
