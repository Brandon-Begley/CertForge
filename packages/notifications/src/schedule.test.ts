import { describe, expect, it } from "vitest";
import { dueReminders, parsePrefs, type LearnerSnapshot } from "./schedule";

// 2026-12-20 is a Sunday. 18:30 in New York = 23:30 UTC.
const base: LearnerSnapshot = {
  now: new Date("2026-12-20T23:30:00Z"),
  timeZone: "America/New_York",
  prefs: { dailyReminder: true, weeklySummary: true, examCountdown: true, reminderTime: "18:00" },
  studyDays: [],
  dailyGoal: 45,
  minutesToday: 10,
  streak: 3,
  examDate: "2026-12-27",
  certification: "CompTIA Network+",
  nextObjective: { key: "1.5", title: "Compare and contrast transmission media and transceivers." },
  week: { minutes: 120, activeDays: 4, answered: 20, correct: 15, completedObjectives: 2 },
};

describe("dueReminders", () => {
  it("sends daily, weekly (Sunday) and countdown (7 days) at the reminder time", () => {
    const r = dueReminders(base);
    expect(r.map((x) => x.kind)).toEqual(["daily_reminder", "weekly_summary", "exam_countdown"]);
    expect(r[0]!.body).toContain("10 of 45 minutes");
    expect(r[0]!.dedupeKey).toBe("daily:2026-12-20");
    expect(r[1]!.body).toContain("75% right");
    expect(r[2]!.title).toBe("7 days until your CompTIA Network+ exam");
  });
  it("sends nothing before the reminder time or long after it", () => {
    expect(dueReminders({ ...base, now: new Date("2026-12-20T22:59:00Z") })).toEqual([]);
    expect(dueReminders({ ...base, now: new Date("2026-12-21T02:01:00Z") })).toEqual([]);
  });
  it("skips the daily reminder when the goal is met or it is not a study day", () => {
    expect(dueReminders({ ...base, minutesToday: 45 }).map((x) => x.kind)).not.toContain("daily_reminder");
    expect(dueReminders({ ...base, studyDays: [1, 2, 3] }).map((x) => x.kind)).not.toContain("daily_reminder");
  });
  it("mentions the streak when nothing was studied yet", () => {
    expect(dueReminders({ ...base, minutesToday: 0 })[0]!.title).toBe("Keep your 3-day streak going");
  });
  it("respects switched-off preferences", () => {
    expect(dueReminders({ ...base, prefs: parsePrefs({ reminderTime: "18:00" }) })).toEqual([]);
  });
});

describe("parsePrefs", () => {
  it("defaults the time and ignores junk", () => {
    expect(parsePrefs({ dailyReminder: true, reminderTime: "25:00" })).toEqual({ dailyReminder: true, weeklySummary: false, examCountdown: false, reminderTime: "18:00" });
    expect(parsePrefs(null).reminderTime).toBe("18:00");
  });
});
