import { describe, expect, it } from "vitest";
import { computeReadiness, DEFAULT_MODEL, type DomainInput, type QuestionAttemptInput, type ReadinessInput } from "./model";

const now = new Date("2026-12-17T12:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);

const domains: DomainInput[] = [
  { id: "1", title: "Concepts", weight: 60, objectiveIds: ["1.1", "1.2", "1.3"] },
  { id: "2", title: "Troubleshooting", weight: 40, objectiveIds: ["2.1", "2.2"] },
];

/** n distinct questions per objective with a given accuracy. */
function attempts(perObjective: Record<string, { n: number; correct: number }>, opts: Partial<QuestionAttemptInput> = {}): QuestionAttemptInput[] {
  const out: QuestionAttemptInput[] = [];
  for (const [oid, { n, correct }] of Object.entries(perObjective)) {
    for (let i = 0; i < n; i++) {
      out.push({ questionId: `${oid}-q${i}`, objectiveIds: [oid], score: i < correct ? 1 : 0, answeredAt: daysAgo(1), difficulty: 3, reviewed: true, ...opts });
    }
  }
  return out;
}

const base = (over: Partial<ReadinessInput>): ReadinessInput => ({ now, domains, attempts: [], mockExams: [], reviews: [], ...over });

describe("insufficient evidence", () => {
  it("returns no score for a brand-new learner", () => {
    const r = computeReadiness(base({}));
    expect(r.status).toBe("insufficient_evidence");
    expect(r.score).toBeNull();
    expect(r.level).toBe("insufficient_evidence");
    expect(r.reasons.join(" ")).toMatch(/0 distinct questions/);
    expect(r.unassessedObjectiveIds).toHaveLength(5);
  });

  it("returns no score when many questions cover too little of the exam", () => {
    // 40 questions, all on one objective (20% of exam by weight)
    const r = computeReadiness(base({ attempts: attempts({ "1.1": { n: 40, correct: 40 } }) }));
    expect(r.status).toBe("insufficient_evidence");
    expect(r.reasons.join(" ")).toMatch(/covers 20%/);
  });

  it("does not count repeated answers to the same question as new evidence", () => {
    const one = attempts({ "1.1": { n: 1, correct: 1 } })[0]!;
    const repeats = Array.from({ length: 50 }, () => ({ ...one }));
    const r = computeReadiness(base({ attempts: repeats }));
    expect(r.evidence.distinctQuestions).toBe(1);
    expect(r.status).toBe("insufficient_evidence");
  });
});

describe("estimated readiness", () => {
  const broad = attempts({ "1.1": { n: 6, correct: 5 }, "1.2": { n: 6, correct: 5 }, "1.3": { n: 6, correct: 5 }, "2.1": { n: 6, correct: 3 }, "2.2": { n: 6, correct: 3 } });

  it("produces an explainable score with components", () => {
    const r = computeReadiness(base({ attempts: broad }));
    expect(r.status).toBe("estimated");
    expect(r.score).toBeGreaterThan(0);
    expect(r.components.map((c) => c.key)).toEqual(["mastery", "mock", "retention", "coverage"]);
    expect(r.components.find((c) => c.key === "mock")!.available).toBe(false);
    expect(r.evidence.coverage).toBeCloseTo(1);
  });

  it("weights domains by exam weight and identifies the weakest objectives", () => {
    const r = computeReadiness(base({ attempts: broad }));
    const d1 = r.domains.find((d) => d.id === "1")!;
    const d2 = r.domains.find((d) => d.id === "2")!;
    expect(d1.mastery!).toBeGreaterThan(d2.mastery!);
    expect(r.weakestObjectives[0]!.domainId).toBe("2");
    const mastery = r.components.find((c) => c.key === "mastery")!.value!;
    expect(mastery).toBeCloseTo(0.6 * d1.mastery! + 0.4 * d2.mastery!, 6);
  });

  it("caps the level without a mock exam even with perfect practice scores", () => {
    const perfect = attempts({ "1.1": { n: 10, correct: 10 }, "1.2": { n: 10, correct: 10 }, "1.3": { n: 10, correct: 10 }, "2.1": { n: 10, correct: 10 }, "2.2": { n: 10, correct: 10 } });
    const r = computeReadiness(base({ attempts: perfect }));
    expect(r.score).toBeGreaterThanOrEqual(DEFAULT_MODEL.levelThresholds.strong);
    expect(r.level).toBe("developing_proficiency");
    expect(r.reasons.join(" ")).toMatch(/capped/);
  });

  it("ignores mock exams made mostly of already-seen questions", () => {
    const r = computeReadiness(
      base({ attempts: broad, mockExams: [{ completedAt: daysAgo(1), score: 0.95, questionCount: 90, unseenCount: 10 }] }),
    );
    expect(r.evidence.countedMockExams).toBe(0);
    expect(r.reasons.join(" ")).toMatch(/excluded/);
  });

  it("can reach strong readiness only with mocks, retention and broad coverage", () => {
    const perfect = attempts({ "1.1": { n: 40, correct: 38 }, "1.2": { n: 40, correct: 38 }, "1.3": { n: 40, correct: 38 }, "2.1": { n: 40, correct: 37 }, "2.2": { n: 40, correct: 37 } });
    const r = computeReadiness(
      base({
        attempts: perfect,
        mockExams: [
          { completedAt: daysAgo(2), score: 0.88, questionCount: 90, unseenCount: 80 },
          { completedAt: daysAgo(9), score: 0.85, questionCount: 90, unseenCount: 85 },
        ],
        reviews: Array.from({ length: 40 }, (_, i) => ({ reviewedAt: daysAgo(i % 10), recalled: i % 10 !== 0, elapsedDays: 4 })),
      }),
    );
    expect(r.level).toBe("strong_readiness");
    expect(r.confidence).toBe("high");
  });

  it("gives unreviewed content less weight than reviewed content", () => {
    const reviewed = computeReadiness(base({ attempts: broad }));
    const unreviewed = computeReadiness(base({ attempts: broad.map((a) => ({ ...a, reviewed: false })) }));
    const ev = (r: typeof reviewed) => r.objectives.reduce((s, o) => s + o.evidence, 0);
    expect(ev(unreviewed)).toBeCloseTo(ev(reviewed) * DEFAULT_MODEL.unreviewedContentWeight, 6);
  });

  it("counts delayed re-tests as retention evidence", () => {
    const q = (i: number, d: number, score: number): QuestionAttemptInput => ({ questionId: `r${i}`, objectiveIds: ["1.1"], score, answeredAt: daysAgo(d), difficulty: 3, reviewed: true });
    const retests = Array.from({ length: 25 }, (_, i) => [q(i, 20, 1), q(i, 5, 1)]).flat();
    const r = computeReadiness(base({ attempts: [...broad, ...retests] }));
    expect(r.evidence.retentionObservations).toBe(25);
    expect(r.components.find((c) => c.key === "retention")!.available).toBe(true);
  });

  it("decays old evidence", () => {
    const fresh = computeReadiness(base({ attempts: broad }));
    const old = computeReadiness(base({ attempts: broad.map((a) => ({ ...a, answeredAt: daysAgo(90) })) }));
    expect(old.objectives[0]!.evidence).toBeLessThan(fresh.objectives[0]!.evidence);
  });
});

describe("drill rounds", () => {
  const now = new Date("2026-12-19T12:00:00Z");
  const domains = [{ id: "1.0", title: "D1", weight: 100, objectiveIds: ["1.1", "1.2"] }];
  const round = (i: number, correct: number, reviewed = true) => ({ roundId: `r${i}`, objectiveIds: ["1.1"], correct, total: 10, finishedAt: now, reviewed });

  it("add mastery evidence to their objectives, but do not count as distinct questions", () => {
    const r = computeReadiness({ now, domains, attempts: [], mockExams: [], reviews: [], drillRounds: [round(1, 9), round(2, 10)] });
    const o = r.objectives.find((x) => x.objectiveId === "1.1")!;
    expect(o.mastery).not.toBeNull();
    expect(o.mastery!).toBeCloseTo((1.9 + 1) / (2 + 2), 5); // Beta prior: two strong rounds -> 72.5%
    expect(r.evidence.distinctQuestions).toBe(0);
    expect(r.status).toBe("insufficient_evidence");
  });

  it("weak drill rounds pull an objective down; unreviewed fact drills count half", () => {
    const strong = computeReadiness({ now, domains, attempts: [], mockExams: [], reviews: [], drillRounds: [round(1, 2), round(2, 3)] });
    expect(strong.objectives.find((x) => x.objectiveId === "1.1")!.mastery!).toBeLessThan(0.4);
    const unreviewed = computeReadiness({ now, domains, attempts: [], mockExams: [], reviews: [], drillRounds: [round(1, 9, false), round(2, 9, false)] });
    expect(unreviewed.objectives.find((x) => x.objectiveId === "1.1")!.evidence).toBeCloseTo(1, 5);
  });
});
