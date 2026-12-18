import { addDays, daysBetween, dayOfWeek } from "./time";

/**
 * A week-by-week study plan. Pure: the caller passes today's date, the exam date (if any), the learner's
 * schedule and every objective with its status and (if assessed) mastery.
 *
 * - New objectives are spread over the weeks left in proportion to each week's study days, in learning order.
 * - Objectives already studied but weak (mastery under 70%) come back for review, weakest and
 *   heaviest-weighted first, one or two a week.
 * - With four or more weeks left, a mid-point mock exam; with two or more, the last week is for mock
 *   exams and the weakest areas.
 * - Pace compares the work left with the time the learner said they have.
 */

export interface PlanObjective {
  key: string;
  title: string;
  domainKey: string;
  /** Exam weight of the objective's domain (percent). */
  domainWeight: number;
  status: "not_started" | "in_progress" | "completed";
  /** 0–1 from the readiness model, or null if not assessed. */
  mastery: number | null;
  /** Minutes of lessons and linked material for the objective (0 if unknown). */
  materialMinutes: number;
}

export interface PlanInput {
  today: string;
  examDate: string | null;
  /** 0 = Sunday … 6; empty means every day. */
  studyDays: number[];
  dailyMinutes: number | null;
  /** In learning order. */
  objectives: PlanObjective[];
}

export type PlanItem =
  | { kind: "learn"; key: string; title: string; minutes: number }
  | { kind: "review"; key: string; title: string; mastery: number }
  | { kind: "mock"; title: string; reason: string };

export interface PlanWeek {
  start: string;
  end: string;
  studyDays: number;
  items: PlanItem[];
}

export interface StudyPlan {
  mode: "dated" | "open" | "past";
  weeks: PlanWeek[];
  objectivesLeft: number;
  minutesNeeded: number;
  /** Minutes the learner has until the exam (dated) or per week (open); null without a daily goal. */
  minutesAvailable: number | null;
  /** null when it can't be judged (no exam date or no daily goal). */
  onTrack: boolean | null;
}

/** Practice and review time assumed per objective on top of its material. */
export const PRACTICE_MINUTES_PER_OBJECTIVE = 30;
const WEAK = 0.7;
const OPEN_WEEKS = 4;

function mondayOf(day: string): string {
  return addDays(day, -((dayOfWeek(day) + 6) % 7));
}

function studyDaysBetween(from: string, to: string, studyDays: number[]): number {
  let n = 0;
  for (let d = from; daysBetween(d, to) >= 0; d = addDays(d, 1)) if (studyDays.length === 0 || studyDays.includes(dayOfWeek(d))) n++;
  return n;
}

export function buildStudyPlan(input: PlanInput): StudyPlan {
  const { today, examDate, studyDays, dailyMinutes } = input;
  const toLearn = input.objectives.filter((o) => o.status !== "completed");
  const weak = input.objectives
    .filter((o) => o.status !== "not_started" && o.mastery !== null && o.mastery < WEAK)
    .sort((a, b) => a.mastery! - b.mastery! || b.domainWeight - a.domainWeight);
  const minutesFor = (o: PlanObjective) => o.materialMinutes + PRACTICE_MINUTES_PER_OBJECTIVE;
  const minutesNeeded = toLearn.reduce((s, o) => s + minutesFor(o), 0);

  if (examDate && daysBetween(today, examDate) < 0) {
    return { mode: "past", weeks: [], objectivesLeft: toLearn.length, minutesNeeded, minutesAvailable: null, onTrack: null };
  }

  // Weeks: from this week to the exam week (dated), or the next four (open).
  const lastDay = examDate ?? addDays(mondayOf(today), OPEN_WEEKS * 7 - 1);
  const weeks: PlanWeek[] = [];
  for (let start = mondayOf(today); daysBetween(start, lastDay) >= 0; start = addDays(start, 7)) {
    const from = daysBetween(start, today) > 0 ? today : start;
    const sunday = addDays(start, 6);
    const end = daysBetween(sunday, lastDay) < 0 ? lastDay : sunday;
    weeks.push({ start: from, end, studyDays: studyDaysBetween(from, end, studyDays), items: [] });
  }

  const dated = Boolean(examDate);
  const finalWeek = dated && weeks.length >= 2 ? weeks[weeks.length - 1]! : null;
  const learnWeeks = weeks.filter((w) => w !== finalWeek && w.studyDays > 0);
  const usable = learnWeeks.length ? learnWeeks : weeks.slice(0, 1);

  // Spread new objectives evenly (open plans: as many as the weekly time allows).
  const weeklyMinutes = dailyMinutes ? dailyMinutes * (studyDays.length || 7) : null;
  let queue = [...toLearn];
  // Dated plans: share new objectives by study days, so a short first week gets less.
  const daySum = usable.reduce((n, w) => n + w.studyDays, 0);
  const weightOf = (w: PlanWeek) => (daySum > 0 ? w.studyDays : 1);
  const totalDays = daySum > 0 ? daySum : usable.length;
  let daysSoFar = 0;
  let assigned = 0;
  usable.forEach((w, i) => {
    let take: number;
    if (dated) {
      daysSoFar += weightOf(w);
      const target = i === usable.length - 1 ? toLearn.length : Math.round((toLearn.length * daysSoFar) / totalDays);
      take = Math.max(0, target - assigned);
      assigned += take;
    }
    else if (weeklyMinutes) {
      take = 0;
      let used = 0;
      while (take < queue.length && (take === 0 || used + minutesFor(queue[take]!) <= weeklyMinutes)) used += minutesFor(queue[take++]!);
    } else take = Math.min(queue.length, 3);
    for (const o of queue.slice(0, take)) w.items.push({ kind: "learn", key: o.key, title: o.title, minutes: minutesFor(o) });
    queue = queue.slice(take);
  });

  // Weak objectives: one or two a week, weakest first, then the rest in the final week.
  let weakQueue = [...weak];
  for (const w of usable) {
    const n = Math.min(weakQueue.length, w.items.length >= 4 ? 1 : 2);
    for (const o of weakQueue.slice(0, n)) w.items.push({ kind: "review", key: o.key, title: o.title, mastery: o.mastery! });
    weakQueue = weakQueue.slice(n);
  }

  if (dated && usable.length >= 3) {
    const mid = usable[Math.floor(usable.length / 2)]!;
    mid.items.push({ kind: "mock", title: "Take a short mock exam", reason: "Checks what has stuck so far and adds evidence to your readiness estimate." });
  }
  if (finalWeek) {
    finalWeek.items.push({ kind: "mock", title: "Take a full-length mock exam", reason: "Practise the pace of the real exam early this week, then review what it shows." });
    for (const o of weakQueue.length ? weakQueue : weak.slice(0, 3)) finalWeek.items.push({ kind: "review", key: o.key, title: o.title, mastery: o.mastery! });
  }

  const minutesAvailable = weeklyMinutes === null ? null : dated ? dailyMinutes! * weeks.reduce((s, w) => s + w.studyDays, 0) : weeklyMinutes;
  const onTrack = dated && minutesAvailable !== null ? minutesAvailable >= minutesNeeded : null;
  return { mode: dated ? "dated" : "open", weeks, objectivesLeft: toLearn.length, minutesNeeded, minutesAvailable, onTrack };
}
