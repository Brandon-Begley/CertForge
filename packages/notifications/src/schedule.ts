/**
 * Which reminders are due for one learner right now. Pure: the worker gathers the numbers, this decides.
 * Reminders go out at the learner's chosen local time (or up to three hours later if the worker was
 * down), once per local day per kind; the caller enforces "once" with the dedupe key.
 */
import { dayOfWeek, daysBetween, localDateKey } from "@certforge/core";

export interface ReminderPrefs {
  dailyReminder: boolean;
  weeklySummary: boolean;
  examCountdown: boolean;
  /** Local time, "HH:MM" (24-hour). */
  reminderTime: string;
}

export const DEFAULT_REMINDER_TIME = "18:00";

export function parsePrefs(value: unknown): ReminderPrefs {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const time = typeof v.reminderTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.reminderTime) ? v.reminderTime : DEFAULT_REMINDER_TIME;
  return { dailyReminder: v.dailyReminder === true, weeklySummary: v.weeklySummary === true, examCountdown: v.examCountdown === true, reminderTime: time };
}

export interface LearnerSnapshot {
  now: Date;
  timeZone: string;
  prefs: ReminderPrefs;
  /** 0 = Sunday; empty = every day. */
  studyDays: number[];
  dailyGoal: number | null;
  minutesToday: number;
  /** Current streak in days, not counting today. */
  streak: number;
  /** YYYY-MM-DD, or null. */
  examDate: string | null;
  certification: string;
  nextObjective: { key: string; title: string } | null;
  week: { minutes: number; activeDays: number; answered: number; correct: number; completedObjectives: number };
}

export interface DueReminder {
  kind: "daily_reminder" | "weekly_summary" | "exam_countdown";
  dedupeKey: string;
  title: string;
  body: string;
  /** Path inside CertForge. */
  href: string;
}

const COUNTDOWN_DAYS = new Set([60, 30, 14, 7, 3, 1, 0]);
const WINDOW_MINUTES = 180;

/** Minutes since local midnight. */
export function localMinutes(now: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function dueReminders(s: LearnerSnapshot): DueReminder[] {
  const [hh, mm] = s.prefs.reminderTime.split(":").map(Number) as [number, number];
  const at = hh * 60 + mm;
  const nowMin = localMinutes(s.now, s.timeZone);
  if (nowMin < at || nowMin >= at + WINDOW_MINUTES) return [];

  const today = localDateKey(s.now, s.timeZone);
  const weekday = dayOfWeek(today);
  const out: DueReminder[] = [];

  const isStudyDay = s.studyDays.length === 0 || s.studyDays.includes(weekday);
  const short = s.dailyGoal ? s.minutesToday < s.dailyGoal : s.minutesToday === 0;
  if (s.prefs.dailyReminder && isStudyDay && short) {
    const progress = s.dailyGoal
      ? `You've studied ${s.minutesToday} of ${s.dailyGoal} minutes today.`
      : "You haven't studied yet today.";
    const next = s.nextObjective ? ` Next up: ${s.nextObjective.key} ${s.nextObjective.title}` : "";
    out.push({
      kind: "daily_reminder",
      dedupeKey: `daily:${today}`,
      title: s.streak > 0 && s.minutesToday === 0 ? `Keep your ${s.streak}-day streak going` : `Time to study for ${s.certification}`,
      body: `${progress}${next}`.trim(),
      href: "/dashboard",
    });
  }

  if (s.prefs.weeklySummary && weekday === 0) {
    const w = s.week;
    const accuracy = w.answered > 0 ? ` (${Math.round((w.correct / w.answered) * 100)}% right)` : "";
    out.push({
      kind: "weekly_summary",
      dedupeKey: `weekly:${today}`,
      title: `Your week in ${s.certification}`,
      body: `${w.minutes} min studied on ${plural(w.activeDays, "day")}, ${plural(w.answered, "question")} answered${accuracy}, ${plural(w.completedObjectives, "objective")} completed.`,
      href: "/progress",
    });
  }

  if (s.prefs.examCountdown && s.examDate) {
    const days = daysBetween(today, s.examDate);
    if (COUNTDOWN_DAYS.has(days)) {
      out.push({
        kind: "exam_countdown",
        dedupeKey: `exam:${today}`,
        title: days === 0 ? `Exam day: ${s.certification}` : `${plural(days, "day")} until your ${s.certification} exam`,
        body: days === 0 ? "Good luck. A light review of your weakest objectives is all you need today." : "Your progress page shows your readiness and the objectives to focus on.",
        href: days === 0 ? "/dashboard" : "/progress",
      });
    }
  }
  return out;
}
