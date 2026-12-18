import { describe, expect, it } from "vitest";
import { allocateSeats, mockTimeLimitMinutes, selectMockQuestions, type MockPoolQuestion } from "./mock";

const domains = [
  { key: "1.0", weight: 23 },
  { key: "2.0", weight: 20 },
  { key: "3.0", weight: 19 },
  { key: "4.0", weight: 14 },
  { key: "5.0", weight: 24 },
];

function seeded(seed = 1) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

describe("allocateSeats", () => {
  it("follows the domain weights and adds up exactly", () => {
    const seats = allocateSeats(domains, { "1.0": 50, "2.0": 50, "3.0": 50, "4.0": 50, "5.0": 50 }, 90);
    expect(seats).toEqual({ "1.0": 21, "2.0": 18, "3.0": 17, "4.0": 12, "5.0": 22 });
    expect(Object.values(seats).reduce((a, b) => a + b, 0)).toBe(90);
  });
  it("gives a short domain's leftover seats to the others", () => {
    const seats = allocateSeats(domains, { "1.0": 40, "2.0": 40, "3.0": 40, "4.0": 2, "5.0": 40 }, 30);
    expect(seats["4.0"]).toBe(2);
    expect(Object.values(seats).reduce((a, b) => a + b, 0)).toBe(30);
  });
  it("never exceeds the pool", () => {
    const seats = allocateSeats(domains, { "1.0": 3, "2.0": 3, "3.0": 3, "4.0": 3, "5.0": 3 }, 90);
    expect(Object.values(seats).reduce((a, b) => a + b, 0)).toBe(15);
  });
});

describe("selectMockQuestions", () => {
  const pool: MockPoolQuestion[] = domains.flatMap((d) =>
    Array.from({ length: 10 }, (_, i) => ({ id: `${d.key}-${i}`, domainKey: d.key, lastAnsweredAt: i < 5 ? new Date(2026, 0, 1 + i) : null })),
  );

  it("prefers unseen questions, then the oldest", () => {
    const r = selectMockQuestions(pool, domains, 30, seeded());
    expect(r.questionIds).toHaveLength(30);
    expect(new Set(r.questionIds).size).toBe(30);
    expect(r.unseenCount).toBe(24); // seats 7/6/6/4/7 against 5 unseen per domain
    const seenPicked = r.questionIds.filter((id) => Number(id.split("-")[1]) < 5).map((id) => Number(id.split("-")[1]));
    expect(Math.max(...seenPicked)).toBeLessThanOrEqual(1); // only the two oldest seen ones
  });
});

describe("mockTimeLimitMinutes", () => {
  it("scales the real exam's pace", () => {
    expect(mockTimeLimitMinutes(30, { durationMinutes: 90, maxQuestions: 90 })).toBe(30);
    expect(mockTimeLimitMinutes(40, { durationMinutes: 60, maxQuestions: 40 })).toBe(60);
    expect(mockTimeLimitMinutes(2, {})).toBe(5);
  });
});
