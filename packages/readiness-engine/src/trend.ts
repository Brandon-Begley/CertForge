import { computeReadiness, DEFAULT_MODEL, type ReadinessInput, type ReadinessModelConfig } from "./model";

export interface TrendPoint {
  at: Date;
  /** 0–100, or null while there was not enough evidence for an estimate. */
  score: number | null;
  /** Share of points earned on mastery evidence (0–1), shown even before an estimate exists. */
  mastery: number | null;
  distinctQuestions: number;
}

/**
 * Readiness as it stood at each instant: the model is re-run using only the evidence that existed then.
 * Nothing is stored, so the history has no gaps and always uses the current model.
 */
export function readinessTrend(input: Omit<ReadinessInput, "now">, instants: Date[], config: ReadinessModelConfig = DEFAULT_MODEL): TrendPoint[] {
  return instants.map((at) => {
    const t = at.getTime();
    const report = computeReadiness(
      {
        now: at,
        domains: input.domains,
        attempts: input.attempts.filter((a) => a.answeredAt.getTime() <= t),
        drillRounds: (input.drillRounds ?? []).filter((r) => r.finishedAt.getTime() <= t),
        mockExams: input.mockExams.filter((m) => m.completedAt.getTime() <= t),
        reviews: input.reviews.filter((r) => r.reviewedAt.getTime() <= t),
      },
      config,
    );
    const mastery = report.components.find((c) => c.key === "mastery");
    return { at, score: report.score, mastery: mastery?.available ? mastery.value : null, distinctQuestions: report.evidence.distinctQuestions };
  });
}
