import { ArrowRight, BookOpen, CalendarDays, Clock, Flame, Plus, Target } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityChart } from "@/components/charts/activity-chart";
import { HowItWorks } from "@/components/how-it-works";
import { LogStudyDialog } from "@/components/log-study-dialog";
import { ReadinessSummary } from "@/components/readiness-summary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { ProgressBar } from "@/components/ui/progress";
import { formatMinutes, pluralize } from "@/lib/utils";
import { getDashboard } from "@/server/learner";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Today" };

const KIND_LABEL: Record<string, string> = { reading: "Reading", video: "Video", practice: "Practice", flashcards: "Flashcards", lab: "Lab", mock_exam: "Mock exam", review: "Review", other: "Other" };

function greeting(timezone: string) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: timezone }).format(new Date()));
  return hour < 5 ? "Burning the midnight oil" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

function Tile({ icon: Icon, label, value, sub }: { icon: typeof Clock; label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0 px-5 py-4">
      <p className="eyebrow flex items-center gap-1.5">
        <Icon className="size-3.5 text-accent" aria-hidden /> {label}
      </p>
      <p className="tabular mt-1.5 font-serif text-2xl font-semibold leading-tight">{value}</p>
      {sub ? <p className="mt-0.5 truncate text-xs text-text-2">{sub}</p> : null}
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const data = await getDashboard(user.id);
  if (!data) redirect("/certifications");
  const { denied } = await searchParams;
  const { study } = data;
  const objectiveOptions = study.domains.flatMap((d) => d.objectives.map((o) => ({ id: o.id, key: o.key, title: o.title })));
  const exam = study.manifest.exam;
  const heroObjective = data.continueObjective ?? data.nextObjective;

  return (
    <>
      {denied ? <Notice tone="warning" className="mb-4">You do not have access to that page.</Notice> : null}
      <section aria-labelledby="dash-greeting" className="ruled mb-6 overflow-hidden rounded-xl border px-5 py-6 sm:pl-16 md:py-7 md:pr-8">
        <p className="eyebrow">
          {study.pack.name} · {exam.code}
          {exam.revision ? ` · ${exam.revision}` : ""}
          {exam.status !== "current" ? (
            <Badge tone="warning" className="ml-2">
              {exam.status}
            </Badge>
          ) : null}
        </p>
        <h1 id="dash-greeting" className="mt-2 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
          {greeting(study.profile.timezone)}, <span className="highlighter">{user.name.split(" ")[0]}</span>.
        </h1>
        <p className="mt-2 max-w-2xl text-base text-text-2">
          {data.daysUntilExam === null
            ? "No exam date yet, so study at your own pace. "
            : data.daysUntilExam > 0
              ? `${pluralize(data.daysUntilExam, "day")} until your exam. `
              : data.daysUntilExam === 0
                ? "Exam day. Good luck! "
                : ""}
          {!data.isStudyDay
            ? "Today is a rest day."
            : data.dailyGoal && data.minutesToday >= data.dailyGoal
              ? "You've hit today's study goal."
              : data.dailyGoal
                ? `${formatMinutes(Math.max(data.dailyGoal - data.minutesToday, 0))} left of today's goal.`
                : ""}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {heroObjective ? (
            <Button asChild variant="primary" className="h-10 max-w-full px-4">
              <Link href={`/learn/${encodeURIComponent(heroObjective.key)}`}>
                <span className="truncate">
                  {data.continueObjective ? "Continue" : "Start"}: {heroObjective.key} {heroObjective.title}
                </span>
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : null}
          <LogStudyDialog
            objectives={objectiveOptions}
            trigger={
              <Button className="h-10 px-4">
                <Plus aria-hidden /> Log study time
              </Button>
            }
          />
        </div>
      </section>

      <HowItWorks />

      <Panel className="mb-6 grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-4 [&>*]:bg-surface">
        <Tile
          icon={CalendarDays}
          label="Exam"
          value={data.daysUntilExam === null ? "No date" : data.daysUntilExam < 0 ? "Passed" : data.daysUntilExam === 0 ? "Today" : pluralize(data.daysUntilExam, "day")}
          sub={data.daysUntilExam === null ? <Link href="/settings" className="text-accent hover:underline">Set an exam date</Link> : study.enrollment.targetExamDate?.toISOString().slice(0, 10)}
        />
        <Tile
          icon={Clock}
          label="Today"
          value={formatMinutes(data.minutesToday)}
          sub={!data.isStudyDay ? "Rest day" : data.dailyGoal ? (data.minutesToday >= data.dailyGoal ? "Daily goal reached" : `of ${formatMinutes(data.dailyGoal)} goal`) : undefined}
        />
        <Tile icon={Flame} label="Streak" value={pluralize(data.streak.current, "day")} sub={data.streak.longest > 0 ? `Longest ${pluralize(data.streak.longest, "day")}` : "Log study time to start one"} />
        <Tile icon={Target} label="Objectives completed" value={`${data.learning.completed}/${data.learning.total}`} sub={data.learning.inProgress ? `${data.learning.inProgress} in progress` : "Self-reported learning progress"} />
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Study activity"
            description={`Last 14 days · ${formatMinutes(data.weekMinutes)} in the last 7 days${data.weekGoal ? ` of ${formatMinutes(data.weekGoal)} planned` : ""}`}
          />
          <PanelBody>
            {data.hasAnyActivity ? (
              <ActivityChart data={data.series} goal={data.dailyGoal} />
            ) : (
              <EmptyState title="No study time logged yet">Log a session after you study. Your streak and weekly totals are calculated from these entries.</EmptyState>
            )}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Readiness" description="Estimated from assessment evidence" />
          <PanelBody>
            <ReadinessSummary report={data.readiness} />
          </PanelBody>
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHeader title="Learning progress by domain" description="Objectives you have marked complete. This is not mastery — mastery comes from assessments." actions={<Button asChild size="sm" variant="ghost"><Link href="/learn">Open Study</Link></Button>} />
          <PanelBody className="flex flex-col gap-3">
            {data.domainProgress.map((d) => (
              <div key={d.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="tabular mr-1.5 text-text-3">{d.key}</span>
                    {d.title}
                  </span>
                  <span className="tabular shrink-0 text-xs text-text-2">
                    {d.completed}/{d.total} · {d.weight}% of exam
                  </span>
                </div>
                <ProgressBar value={d.completed} max={d.total} label={`${d.title}: ${d.completed} of ${d.total} objectives complete`} className="mt-1" />
              </div>
            ))}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader title="Next up" />
          <PanelBody className="flex flex-col gap-3">
            {data.continueObjective ? (
              <div>
                <p className="text-xs text-text-3">Continue</p>
                <Link href={`/learn/${encodeURIComponent(data.continueObjective.key)}`} className="group mt-0.5 flex items-start gap-2 text-sm font-medium hover:text-accent">
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  <span>
                    <span className="tabular mr-1 text-text-3">{data.continueObjective.key}</span>
                    {data.continueObjective.title}
                  </span>
                </Link>
              </div>
            ) : null}
            {data.nextObjective && data.nextObjective.id !== data.continueObjective?.id ? (
              <div>
                <p className="text-xs text-text-3">{data.continueObjective ? "After that" : study.profile.experienceLevel === "new_to_it" ? "Start here (foundations-first order)" : "Start here"}</p>
                <Link href={`/learn/${encodeURIComponent(data.nextObjective.key)}`} className="mt-0.5 flex items-start gap-2 text-sm font-medium hover:text-accent">
                  <ArrowRight className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  <span>
                    <span className="tabular mr-1 text-text-3">{data.nextObjective.key}</span>
                    {data.nextObjective.title}
                  </span>
                </Link>
              </div>
            ) : null}
            {!data.continueObjective && !data.nextObjective ? <EmptyState title="Every objective is marked complete">Review weak areas or take practice assessments as they become available.</EmptyState> : null}
          </PanelBody>
        </Panel>

        <Panel className="lg:col-span-3">
          <PanelHeader title="Recent study sessions" />
          {data.recentActivity.length === 0 ? (
            <PanelBody>
              <EmptyState title="Nothing logged yet" />
            </PanelBody>
          ) : (
            <ul className="divide-y">
              {data.recentActivity.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <span className="tabular w-16 shrink-0 text-text-2">{formatMinutes(a.minutes)}</span>
                  <Badge>{KIND_LABEL[a.kind] ?? a.kind}</Badge>
                  <span className="min-w-0 flex-1 truncate">{a.objective ? `${a.objective.key} ${a.objective.title}` : a.note || "General study"}</span>
                  <time className="shrink-0 text-xs text-text-3" dateTime={a.occurredAt.toISOString()}>
                    {a.occurredAt.toLocaleString("en-US", { timeZone: study.profile.timezone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
