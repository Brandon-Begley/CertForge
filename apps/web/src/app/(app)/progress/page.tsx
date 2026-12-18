import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, minutesLabel, Section } from "@/components/cfx/bits";
import { AccuracyChart, ReadinessTrendChart, WeeklyMinutesChart } from "@/components/cfx/charts";
import { ProgressLine, SegmentedGauge } from "@/components/cfx/gauge";
import { ActivityHeatmap } from "@/components/cfx/heatmap";
import { db } from "@/server/db";
import { getDashboard, readinessHistory } from "@/server/learner";
import { MIN_UNSEEN_SHARE } from "@/server/mock";
import { getDailyActivity } from "@/server/study-data";
import { requireUser } from "@/server/session";
import { dayOfWeek } from "@certforge/core";

export const dynamic = "force-dynamic";
export const metadata = { title: "Progress" };

export default async function ProgressPage() {
  const user = await requireUser();
  const dash = await getDashboard(user.id);
  if (!dash) redirect("/certifications");
  const { study, readiness } = dash;
  const [daily, mocks, trend] = await Promise.all([
    getDailyActivity(user.id, study.enrollment.id, study.profile.timezone, new Date(), 182),
    db().mockExam.findMany({
      where: { enrollmentId: study.enrollment.id, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      take: 10,
      select: { id: true, submittedAt: true, score: true, questionCount: true, answered: true, unseenCount: true, late: true, timeLimitSec: true, startedAt: true },
    }),
    readinessHistory(study),
  ]);
  const dateFmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: study.profile.timezone });

  const answered = daily.reduce((s, d) => s + d.answered, 0);
  const correct = daily.reduce((s, d) => s + d.correct, 0);
  const minutes = daily.reduce((s, d) => s + d.minutes, 0);
  const completedShare = dash.learning.total ? dash.learning.completed / dash.learning.total : 0;

  // Weekly logged minutes, Monday-start weeks, last 12.
  const weeks: Array<{ start: string; minutes: number }> = [];
  for (const d of daily) {
    if (weeks.length === 0 || dayOfWeek(d.date) === 1) weeks.push({ start: d.date, minutes: 0 });
    weeks[weeks.length - 1]!.minutes += d.minutes;
  }
  const lastWeeks = weeks.slice(-12);

  const titleOf = new Map(study.domains.flatMap((d) => d.objectives.map((o) => [o.key, o.title] as const)));
  const weak = readiness.weakestObjectives.filter((o) => o.mastery !== null).slice(0, 6);

  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-8">
      <div>
        <p className="text-[14px] text-text-2">
          {study.pack.name} {study.pack.examCode}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Progress and readiness</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.2fr]">
        <Card className="flex flex-col items-center gap-2 pt-6">
          <SegmentedGauge
            value={readiness.score === null ? null : readiness.score / 100}
            label="Exam readiness"
            caption={readiness.status === "estimated" ? `${readiness.level.replace(/_/g, " ")} · ${readiness.confidence} confidence` : "Not enough evidence yet"}
          />
          <p className="text-center text-[13px] text-text-2">How likely you are to pass, estimated from practice answers and mock exams.</p>
        </Card>
        <Card className="flex flex-col items-center gap-2 pt-6">
          <SegmentedGauge value={completedShare} label="Course completion" caption={`${dash.learning.completed} of ${dash.learning.total} objectives done`} />
          <p className="text-center text-[13px] text-text-2">Objectives you have marked done. This is not a readiness score.</p>
        </Card>
        <Card className="grid grid-cols-2 gap-4 md:col-span-2 xl:col-span-1">
          <Stat label="Questions answered" value={String(readiness.evidence.attempts)} sub={`${readiness.evidence.distinctQuestions} different`} />
          <Stat label="Accuracy, last 6 months" value={answered ? `${Math.round((correct / answered) * 100)}%` : "—"} sub={answered ? `${correct} of ${answered}` : "No answers yet"} />
          <Stat label="Study time logged" value={minutesLabel(minutes)} sub="Last 6 months" />
          <Stat label="Streak" value={`${dash.streak.current} day${dash.streak.current === 1 ? "" : "s"}`} sub={`Longest ${dash.streak.longest}`} />
        </Card>
      </div>

      <Section title="How readiness is worked out">
        <Card className="flex flex-col gap-4">
          <ul className="grid gap-3 sm:grid-cols-2">
            {readiness.components.map((c) => (
              <li key={c.key} className="flex items-start gap-3 rounded-xl bg-surface-2 p-3">
                <span className={c.available ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-success-soft text-success" : "flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-3 text-text-3"}>
                  {c.available ? <Check className="size-4" aria-label="Included" /> : <Minus className="size-4" aria-label="Not included yet" />}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-[14px] font-medium">
                    {c.label} <span className="font-normal text-text-2">· {Math.round(c.weight * 100)}% of the score</span>
                  </span>
                  <span className="text-[13px] text-text-2">{c.available && c.value !== null ? `${Math.round(c.value * 100)}%. ` : ""}{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          {readiness.nextSteps.length ? (
            <div>
              <p className="mb-1 text-[14px] font-medium">Next steps</p>
              <ul className="list-disc pl-5 text-[14px] text-text-2">
                {readiness.nextSteps.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </Section>

      <Section title="Readiness over time">
        <Card className="flex flex-col gap-2">
          <ReadinessTrendChart points={trend} />
          <p className="text-[13px] text-text-2">Worked out again for each day from the answers, mock exams and flashcard reviews you had by then, so it never has gaps. Last 60 days.</p>
        </Card>
      </Section>

      <Section title="Mock exams">
        <Card>
          {mocks.length ? (
            <div className="cfx-scroll">
              <table className="w-full min-w-[520px] text-left text-[14px]">
                <thead className="text-[13px] text-text-2">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Score</th>
                    <th className="py-2 pr-3 font-medium">Answered</th>
                    <th className="py-2 pr-3 font-medium">Time used</th>
                    <th className="py-2 font-medium">Readiness</th>
                  </tr>
                </thead>
                <tbody>
                  {mocks.map((m) => {
                    const counted = !m.late && m.questionCount > 0 && m.unseenCount / m.questionCount >= MIN_UNSEEN_SHARE;
                    const used = Math.min(m.timeLimitSec, Math.round((m.submittedAt!.getTime() - m.startedAt.getTime()) / 1000));
                    return (
                      <tr key={m.id} className="border-t border-border">
                        <td className="py-2.5 pr-3">{dateFmt.format(m.submittedAt!)}</td>
                        <td className="py-2.5 pr-3 font-medium tabular">{Math.round((m.score ?? 0) * 100)}%</td>
                        <td className="py-2.5 pr-3 tabular">
                          {m.answered ?? 0} of {m.questionCount}
                        </td>
                        <td className="py-2.5 pr-3 tabular">
                          {Math.round(used / 60)} of {Math.round(m.timeLimitSec / 60)} min
                        </td>
                        <td className="py-2.5 text-text-2">{m.late ? "Not counted: handed in late" : counted ? "Counted" : "Not counted: mostly repeat questions"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[14px] text-text-2">
              No mock exams yet.{" "}
              <Link href="/practice?mode=mock" className="text-accent">
                Take a timed mock exam
              </Link>{" "}
              when you&apos;ve covered most objectives: it&apos;s 30% of the readiness estimate.
            </p>
          )}
        </Card>
      </Section>

      <Section title="Domain mastery">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {readiness.domains.map((d) => (
            <Link key={d.id} href={`/practice?domain=${encodeURIComponent(d.id)}`} className="cfx-card flex flex-col items-center px-3 pt-5 pb-4 transition-colors hover:border-accent" aria-label={`Practise ${d.title}`}>
              <SegmentedGauge value={d.mastery} label={d.title} caption={d.mastery === null ? "Not assessed yet" : `${d.weight}% of exam`} segments={18} />
              <span className="mt-1 text-[13px] text-accent">Practise</span>
            </Link>
          ))}
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Practice accuracy by day">
          <Card>
            <AccuracyChart days={daily} />
          </Card>
        </Section>
        <Section title="Study time per week">
          <Card>
            <WeeklyMinutesChart weeks={lastWeeks} />
          </Card>
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Section title="Study consistency">
          <Card className="cfx-scroll">
            <ActivityHeatmap days={daily} views={["half", "month", "week"]} initial="half" />
          </Card>
        </Section>
        <Section title="Weakest objectives">
          <Card>
            {weak.length ? (
              <ul className="flex flex-col gap-3">
                {weak.map((o) => (
                  <li key={o.objectiveId}>
                    <Link href={`/practice?objective=${o.objectiveId}`} className="flex flex-col gap-1.5 rounded-xl p-2 hover:bg-surface-2">
                      <span className="flex justify-between gap-3 text-[14px]">
                        <span className="line-clamp-1">
                          <span className="font-medium">{o.objectiveId}</span> {titleOf.get(o.objectiveId)}
                        </span>
                        <span className="shrink-0 text-text-2 tabular">{Math.round(o.mastery! * 100)}%</span>
                      </span>
                      <ProgressLine value={o.mastery!} label={`${o.objectiveId} mastery`} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-text-2">No objective has enough answers yet to call it weak.</p>
            )}
          </Card>
        </Section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="flex flex-col rounded-xl bg-surface-2 p-3">
      <span className="text-[13px] text-text-2">{label}</span>
      <span className="text-[22px] font-semibold tabular">{value}</span>
      <span className="text-[12px] text-text-3">{sub}</span>
    </div>
  );
}
