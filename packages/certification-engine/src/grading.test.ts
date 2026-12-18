import { questionSchema, type PackQuestion } from "@certforge/schemas";
import { describe, expect, it } from "vitest";
import { correctAnswer, gradeResponse, publicQuestion, shuffled } from "./grading";

const base = { revision: 1, objectiveIds: ["1.1"], difficulty: 2, stem: "Stem", explanation: "Because.", reviewStatus: "draft", origin: "ai_generated" };
const q = (extra: Record<string, unknown>): PackQuestion => questionSchema.parse({ id: "q1", ...base, ...extra });

const single = q({ type: "single_choice", choices: [{ id: "a", text: "A", explanation: "no" }, { id: "b", text: "B" }, { id: "c", text: "C" }], answer: { choiceId: "b" } });
const multi = q({ type: "multiple_choice", choices: ["a", "b", "c", "d"].map((id) => ({ id, text: id })), answer: { choiceIds: ["a", "c"] } });
const multiPartial = q({ type: "multiple_choice", partialCredit: true, choices: ["a", "b", "c", "d"].map((id) => ({ id, text: id })), answer: { choiceIds: ["a", "c"] } });
const tf = q({ type: "true_false", answer: { value: false } });
const match = q({
  type: "matching",
  prompts: [{ id: "p1", text: "SSH" }, { id: "p2", text: "HTTPS" }, { id: "p3", text: "DNS" }],
  targets: [{ id: "t1", text: "22" }, { id: "t2", text: "443" }, { id: "t3", text: "53" }],
  answer: { pairs: [{ promptId: "p1", targetId: "t1" }, { promptId: "p2", targetId: "t2" }, { promptId: "p3", targetId: "t3" }] },
});
const order = q({ type: "ordering", items: [{ id: "s2", text: "two" }, { id: "s1", text: "one" }, { id: "s3", text: "three" }], answer: { order: ["s1", "s2", "s3"] } });
const blank = q({ type: "fill_blank", stem: "HTTPS uses port _____.", answer: { accepted: ["443", "TCP 443"] } });

describe("publicQuestion", () => {
  it("never includes answers or explanations", () => {
    for (const item of [single, multi, tf, match, order, blank]) {
      const json = JSON.stringify(publicQuestion(item, 7));
      expect(json).not.toContain("answer");
      expect(json).not.toContain("explanation");
      expect(json).not.toContain("Because.");
    }
  });
  it("tells multiple-choice learners how many to pick, and shuffles deterministically", () => {
    expect(publicQuestion(multi, 1).pick).toBe(2);
    expect(publicQuestion(multi, 42).choices).toEqual(publicQuestion(multi, 42).choices);
    expect(shuffled([1, 2, 3, 4, 5], 3).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("gradeResponse", () => {
  it("grades single choice, true/false and fill-in-the-blank", () => {
    expect(gradeResponse(single, { type: "single_choice", choiceId: "b" })).toEqual({ score: 1, correct: true });
    expect(gradeResponse(single, { type: "single_choice", choiceId: "a" }).correct).toBe(false);
    expect(gradeResponse(tf, { type: "true_false", value: false }).correct).toBe(true);
    expect(gradeResponse(blank, { type: "fill_blank", text: "  tcp   443 " }).correct).toBe(true);
    expect(gradeResponse(blank, { type: "fill_blank", text: "" }).correct).toBe(false);
  });
  it("requires the exact set for multiple choice unless partial credit is on", () => {
    expect(gradeResponse(multi, { type: "multiple_choice", choiceIds: ["c", "a"] }).correct).toBe(true);
    expect(gradeResponse(multi, { type: "multiple_choice", choiceIds: ["a"] }).score).toBe(0);
    expect(gradeResponse(multi, { type: "multiple_choice", choiceIds: ["a", "b", "c", "d"] }).score).toBe(0);
    expect(gradeResponse(multiPartial, { type: "multiple_choice", choiceIds: ["a"] }).score).toBe(0.5);
    expect(gradeResponse(multiPartial, { type: "multiple_choice", choiceIds: ["a", "b"] }).score).toBe(0);
  });
  it("gives partial credit for matching and exact-only for ordering by default", () => {
    expect(gradeResponse(match, { type: "matching", pairs: [{ promptId: "p1", targetId: "t1" }, { promptId: "p2", targetId: "t3" }, { promptId: "p3", targetId: "t2" }] }).score).toBeCloseTo(1 / 3);
    expect(gradeResponse(order, { type: "ordering", order: ["s1", "s2", "s3"] }).correct).toBe(true);
    expect(gradeResponse(order, { type: "ordering", order: ["s1", "s3", "s2"] }).score).toBe(0);
  });
  it("scores a response of the wrong type as zero", () => {
    expect(gradeResponse(single, { type: "true_false", value: true }).score).toBe(0);
  });
  it("round-trips: the reported correct answer grades as correct", () => {
    for (const item of [single, multi, tf, match, order, blank]) expect(gradeResponse(item, correctAnswer(item)).correct).toBe(true);
  });
});
