import { describe, expect, it } from "vitest";
import { buildStudyPlan, type PlanObjective } from "./study-plan";

const obj = (key: string, extra: Partial<PlanObjective> = {}): PlanObjective => ({
  key,
  title: `Objective ${key}`,
  domainKey: key.split(".")[0]!,
  domainWeight: 20,
  status: "not_started",
  mastery: null,
  materialMinutes: 30,
  ...extra,
});

describe("buildStudyPlan", () => {
  // 2027-01-04 is a Monday.
  const objectives = Array.from({ length: 10 }, (_, i) => obj(`1.${i + 1}`));

  it("spreads new objectives over the weeks before the exam and keeps the last week for mock exams", () => {
    const plan = buildStudyPlan({ today: "2027-01-04", examDate: "2027-02-05", studyDays: [1, 3, 5], dailyMinutes: 60, objectives });
    expect(plan.mode).toBe("dated");
    expect(plan.weeks).toHaveLength(5);
    const learnt = plan.weeks.flatMap((w) => w.items.filter((i) => i.kind === "learn"));
    expect(learnt).toHaveLength(10);
    expect(plan.weeks.at(-1)!.items.some((i) => i.kind === "mock" && i.title.includes("full-length"))).toBe(true);
    expect(plan.weeks.at(-1)!.items.some((i) => i.kind === "learn")).toBe(false);
    expect(plan.weeks.slice(0, 4).every((w) => w.items.filter((i) => i.kind === "learn").length >= 2)).toBe(true);
    // 10 objectives × (30 + 30) = 600 min needed; 60 min × 15 study days (Mon/Wed/Fri, 4 Jan to Fri 5 Feb) = 900.
    expect(plan.minutesNeeded).toBe(600);
    expect(plan.minutesAvailable).toBe(900);
    expect(plan.onTrack).toBe(true);
  });

  it("gives a week with fewer study days fewer new objectives", () => {
    // Saturday 9 Jan: one study day left this week (Sunday off), then full weeks of Mon–Fri.
    const plan = buildStudyPlan({ today: "2027-01-09", examDate: "2027-02-12", studyDays: [1, 2, 3, 4, 5, 6], dailyMinutes: 60, objectives });
    const counts = plan.weeks.map((w) => w.items.filter((i) => i.kind === "learn").length);
    expect(counts[0]).toBeLessThanOrEqual(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(10);
  });

  it("starts the first week today, not on Monday", () => {
    const plan = buildStudyPlan({ today: "2027-01-07", examDate: "2027-01-31", studyDays: [], dailyMinutes: 10, objectives });
    expect(plan.weeks[0]!.start).toBe("2027-01-07");
    expect(plan.weeks[0]!.studyDays).toBe(4);
    expect(plan.onTrack).toBe(false);
  });

  it("brings weak objectives back for review, weakest first", () => {
    const mixed = [obj("1.1", { status: "completed", mastery: 0.4 }), obj("1.2", { status: "in_progress", mastery: 0.6 }), obj("1.3", { status: "completed", mastery: 0.9 }), obj("1.4")];
    const plan = buildStudyPlan({ today: "2027-01-04", examDate: null, studyDays: [], dailyMinutes: 30, objectives: mixed });
    const reviews = plan.weeks.flatMap((w) => w.items.filter((i) => i.kind === "review").map((i) => (i as { key: string }).key));
    expect(reviews).toEqual(["1.1", "1.2"]);
    expect(plan.weeks.flatMap((w) => w.items).some((i) => i.kind === "learn" && i.key === "1.3")).toBe(false);
  });

  it("without an exam date plans four weeks at the learner's pace", () => {
    const plan = buildStudyPlan({ today: "2027-01-04", examDate: null, studyDays: [1, 2, 3, 4, 5], dailyMinutes: 12, objectives });
    expect(plan.mode).toBe("open");
    expect(plan.weeks).toHaveLength(4);
    // 60 min a week → one 60-min objective a week.
    expect(plan.weeks.map((w) => w.items.filter((i) => i.kind === "learn").length)).toEqual([1, 1, 1, 1]);
    expect(plan.onTrack).toBeNull();
  });

  it("reports a past exam date", () => {
    expect(buildStudyPlan({ today: "2027-03-01", examDate: "2027-02-01", studyDays: [], dailyMinutes: 30, objectives }).mode).toBe("past");
  });
});
