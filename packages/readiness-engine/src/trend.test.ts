import { describe, expect, it } from "vitest";
import { readinessTrend } from "./trend";

const domains = [{ id: "1.0", title: "One", weight: 100, objectiveIds: ["1.1", "1.2"] }];
const day = (n: number) => new Date(Date.UTC(2026, 0, n, 12));

describe("readinessTrend", () => {
  it("only uses evidence that existed at each point", () => {
    const attempts = Array.from({ length: 40 }, (_, i) => ({
      questionId: `q${i}`,
      objectiveIds: [i % 2 ? "1.1" : "1.2"],
      score: 1,
      answeredAt: day(i < 20 ? 2 : 10),
      difficulty: 3,
      reviewed: true,
    }));
    const [before, middle, after] = readinessTrend({ domains, attempts, mockExams: [], reviews: [] }, [day(1), day(5), day(12)]);
    expect(before!.distinctQuestions).toBe(0);
    expect(before!.mastery).toBeNull();
    expect(middle!.distinctQuestions).toBe(20);
    expect(after!.distinctQuestions).toBe(40);
    expect(after!.mastery).toBeGreaterThan(0.5);
  });
});
