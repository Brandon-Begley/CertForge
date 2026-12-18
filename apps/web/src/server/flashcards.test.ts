import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("./db", () => ({ db: () => ({}) }));
const { getScheduler, intervalLabel, reviveCard } = await import("./flashcards");

describe("intervalLabel", () => {
  it("rounds to a readable unit", () => {
    expect(intervalLabel(30_000)).toBe("1 min");
    expect(intervalLabel(10 * 60_000)).toBe("10 min");
    expect(intervalLabel(14 * 3_600_000)).toBe("14 h");
    expect(intervalLabel(5 * 86_400_000)).toBe("5 d");
    expect(intervalLabel(90 * 86_400_000)).toBe("3 mo");
    expect(intervalLabel(400 * 86_400_000)).toBe("1.1 y");
  });
});

describe("scheduler", () => {
  it("brings a forgotten card back within minutes and a known one days later, and survives a JSON round trip", async () => {
    const s = await getScheduler();
    const now = new Date("2026-03-02T09:00:00Z");
    const card = s.newCard({ now });
    const again = s.review({ card: card as never, grade: 1 as never, now }).card;
    expect(again.dueAt.getTime() - now.getTime()).toBeLessThanOrEqual(10 * 60_000);
    const good = s.review({ card: card as never, grade: 3 as never, now }).card;
    expect(good.dueAt.getTime() - now.getTime()).toBeGreaterThan(86_400_000);

    const stored = JSON.parse(JSON.stringify(good));
    const later = new Date(good.dueAt.getTime() + 60_000);
    const next = s.review({ card: reviveCard(stored), grade: 3, now: later } as never).card;
    expect(next.reps).toBe(2);
    expect(next.dueAt.getTime()).toBeGreaterThan(good.dueAt.getTime());
  });
});
