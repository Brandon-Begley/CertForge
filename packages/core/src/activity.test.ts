import { describe, expect, it } from "vitest";
import { computeStreak, dailySeries, minutesByDay } from "./activity";

const at = (iso: string, minutes = 30) => ({ occurredAt: new Date(iso), minutes });

describe("activity statistics", () => {
  it("buckets by the learner's local day", () => {
    // 03:30 UTC on the 10th is still the 9th in Chicago
    const m = minutesByDay([at("2026-12-10T03:30:00Z", 20), at("2026-12-10T15:00:00Z", 10)], "America/Chicago");
    expect(m.get("2026-12-09")).toBe(20);
    expect(m.get("2026-12-10")).toBe(10);
  });

  it("counts a streak through yesterday when today has no study yet", () => {
    const now = new Date("2026-12-17T14:00:00Z");
    const s = computeStreak([at("2026-12-14T15:00:00Z"), at("2026-12-15T15:00:00Z"), at("2026-12-16T15:00:00Z")], "UTC", now);
    expect(s).toEqual({ current: 3, longest: 3, includesToday: false });
  });

  it("breaks the streak after a missed day and remembers the longest run", () => {
    const now = new Date("2026-12-17T14:00:00Z");
    const s = computeStreak(
      [at("2026-12-01T12:00:00Z"), at("2026-12-02T12:00:00Z"), at("2026-12-03T12:00:00Z"), at("2026-12-04T12:00:00Z"), at("2026-12-17T12:00:00Z")],
      "UTC",
      now,
    );
    expect(s.current).toBe(1);
    expect(s.longest).toBe(4);
    expect(s.includesToday).toBe(true);
  });

  it("is zero for no activity", () => {
    expect(computeStreak([], "UTC", new Date()).current).toBe(0);
  });

  it("handles DST transitions without skipping days", () => {
    // US DST ends 2026-11-01. Daily study at 21:00 local across the change.
    const recs = [at("2026-10-31T02:00:00Z"), at("2026-11-01T02:00:00Z"), at("2026-11-02T03:00:00Z"), at("2026-11-03T03:00:00Z")];
    const s = computeStreak(recs, "America/Chicago", new Date("2026-11-03T04:00:00Z"));
    expect(s.current).toBe(4);
  });

  it("builds a zero-filled daily series", () => {
    const series = dailySeries([at("2026-12-16T12:00:00Z", 45)], "UTC", new Date("2026-12-17T12:00:00Z"), 7);
    expect(series).toHaveLength(7);
    expect(series[0]!.date).toBe("2026-12-11");
    expect(series[5]).toEqual({ date: "2026-12-16", minutes: 45 });
    expect(series[6]).toEqual({ date: "2026-12-17", minutes: 0 });
  });
});
