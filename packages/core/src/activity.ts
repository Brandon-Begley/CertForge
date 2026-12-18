/**
 * Study activity statistics. Pure functions over (instant, minutes) records, evaluated in the learner's
 * timezone so a session at 23:30 local time counts for that local day, across DST changes.
 */
import { addDays, localDateKey } from "./time";

export interface ActivityRecord {
  occurredAt: Date;
  minutes: number;
}

/** Minutes per local calendar day. */
export function minutesByDay(records: ActivityRecord[], timeZone: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of records) {
    const key = localDateKey(r.occurredAt, timeZone);
    out.set(key, (out.get(key) ?? 0) + Math.max(0, r.minutes));
  }
  return out;
}

export interface Streak {
  current: number;
  longest: number;
  /** True if the current streak already includes today. */
  includesToday: boolean;
}

/**
 * A streak is consecutive local days with any study. Today does not break the streak until it is over:
 * if today has no study yet, the streak counts back from yesterday.
 */
export function computeStreak(records: ActivityRecord[], timeZone: string, now: Date): Streak {
  const days = new Set([...minutesByDay(records, timeZone)].filter(([, m]) => m > 0).map(([d]) => d));
  const today = localDateKey(now, timeZone);
  const includesToday = days.has(today);
  let cursor = includesToday ? today : addDays(today, -1);
  let current = 0;
  while (days.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  let longest = 0;
  for (const d of days) {
    if (days.has(addDays(d, -1))) continue; // not a run start
    let len = 0;
    let c = d;
    while (days.has(c)) {
      len++;
      c = addDays(c, 1);
    }
    longest = Math.max(longest, len);
  }
  return { current, longest: Math.max(longest, current), includesToday };
}

/** The last `n` local days ending today, oldest first, with minutes studied. */
export function dailySeries(records: ActivityRecord[], timeZone: string, now: Date, n: number): Array<{ date: string; minutes: number }> {
  const byDay = minutesByDay(records, timeZone);
  const today = localDateKey(now, timeZone);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - (n - 1));
    return { date, minutes: byDay.get(date) ?? 0 };
  });
}
