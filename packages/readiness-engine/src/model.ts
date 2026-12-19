/**
 * Readiness model v1 (ADR-0009, docs/readiness-model.md).
 *
 * A study-planning estimate, NOT a pass probability and NOT a vendor scaled score.
 * Pure function: evidence in, explainable report out. No I/O.
 */

export const READINESS_MODEL_VERSION = "1.1.0";

export interface ReadinessModelConfig {
  weights: { mastery: number; mock: number; retention: number; coverage: number };
  /** Minimum distinct questions answered before any score is shown. */
  minDistinctQuestions: number;
  /** Minimum domain-weighted objective coverage (0–1) before any score is shown. */
  minCoverage: number;
  /** Effective evidence weight needed before an objective counts as assessed. */
  minObjectiveEvidence: number;
  /** Half-life in days for recency weighting of question attempts. */
  recencyHalfLifeDays: number;
  /** Weight of a repeat attempt of a question already seen (memorization guard). */
  repeatAttemptWeight: number;
  /** Weight of attempts on content that has not been human-reviewed. */
  unreviewedContentWeight: number;
  /** Mastery evidence of one drill round of 10 problems, relative to one fresh question attempt. */
  drillRoundWeight: number;
  /** A mock exam counts only if at least this share of its questions were unseen. */
  minMockUnseenShare: number;
  /** Minimum retention observations (flashcard reviews + delayed re-tests). */
  minRetentionObservations: number;
  /** Days between attempts for a re-test to count as delayed recall. */
  delayedRecallDays: number;
  levelThresholds: { developing: number; approaching: number; strong: number };
}

export const DEFAULT_MODEL: ReadinessModelConfig = {
  weights: { mastery: 0.35, mock: 0.3, retention: 0.2, coverage: 0.15 },
  minDistinctQuestions: 25,
  minCoverage: 0.3,
  minObjectiveEvidence: 2,
  recencyHalfLifeDays: 30,
  repeatAttemptWeight: 0.3,
  unreviewedContentWeight: 0.5,
  drillRoundWeight: 1,
  minMockUnseenShare: 0.5,
  minRetentionObservations: 20,
  delayedRecallDays: 7,
  levelThresholds: { developing: 50, approaching: 70, strong: 82 },
};

export interface DomainInput {
  id: string;
  title: string;
  /** Exam weight in percent. */
  weight: number;
  objectiveIds: string[];
}

export interface QuestionAttemptInput {
  questionId: string;
  objectiveIds: string[];
  /** 0–1 (partial credit allowed). */
  score: number;
  answeredAt: Date;
  difficulty: number; // 1–5
  /** Whether the question content has been human-reviewed. */
  reviewed: boolean;
  /** Attempt was part of a mock exam (also reported separately via mockExams). */
  inMockExam?: boolean;
}

/**
 * A finished drill round. Rounds add to objective mastery (never to the distinct-question count or
 * coverage gates, so drills alone cannot unlock a score).
 */
export interface DrillRoundInput {
  roundId: string;
  objectiveIds: string[];
  correct: number;
  total: number;
  finishedAt: Date;
  /** False for fact drills nobody has reviewed; calculated drills count as reviewed. */
  reviewed: boolean;
}

export interface MockExamInput {
  completedAt: Date;
  /** 0–1 raw share of points earned. */
  score: number;
  questionCount: number;
  /** How many of its questions the learner had never seen before. */
  unseenCount: number;
}

export interface RetentionReviewInput {
  reviewedAt: Date;
  /** Recalled successfully (flashcard rating other than "again"). */
  recalled: boolean;
  /** Days since the previous review of the same card; new cards (0) are not retention evidence. */
  elapsedDays: number;
}

export interface ReadinessInput {
  now: Date;
  domains: DomainInput[];
  attempts: QuestionAttemptInput[];
  /** Optional for callers that predate drills. */
  drillRounds?: DrillRoundInput[];
  mockExams: MockExamInput[];
  reviews: RetentionReviewInput[];
}

export type ReadinessLevel = "insufficient_evidence" | "building_foundations" | "developing_proficiency" | "approaching_readiness" | "strong_readiness";

export interface ComponentResult {
  key: "mastery" | "mock" | "retention" | "coverage";
  label: string;
  weight: number;
  available: boolean;
  /** 0–1 when available. */
  value: number | null;
  detail: string;
}

export interface ObjectiveMastery {
  objectiveId: string;
  domainId: string;
  /** 0–1 smoothed mastery estimate; null if not assessed. */
  mastery: number | null;
  evidence: number;
  distinctQuestions: number;
}

export interface DomainResult {
  id: string;
  title: string;
  weight: number;
  mastery: number | null;
  assessedObjectives: number;
  totalObjectives: number;
}

export interface ReadinessReport {
  modelVersion: string;
  status: "insufficient_evidence" | "estimated";
  /** 0–100, only when status is "estimated". */
  score: number | null;
  level: ReadinessLevel;
  confidence: "low" | "medium" | "high";
  components: ComponentResult[];
  domains: DomainResult[];
  objectives: ObjectiveMastery[];
  weakestObjectives: ObjectiveMastery[];
  unassessedObjectiveIds: string[];
  reasons: string[];
  nextSteps: string[];
  evidence: { distinctQuestions: number; attempts: number; countedMockExams: number; retentionObservations: number; coverage: number };
}

const DAY = 86_400_000;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function computeReadiness(input: ReadinessInput, config: ReadinessModelConfig = DEFAULT_MODEL): ReadinessReport {
  const reasons: string[] = [];
  const nextSteps: string[] = [];
  const objectiveToDomain = new Map<string, string>();
  for (const d of input.domains) for (const o of d.objectiveIds) objectiveToDomain.set(o, d.id);
  const totalDomainWeight = input.domains.reduce((s, d) => s + d.weight, 0) || 1;

  // --- Objective mastery from question attempts -------------------------------------------------
  const ordered = [...input.attempts].sort((a, b) => a.answeredAt.getTime() - b.answeredAt.getTime());
  const firstSeen = new Map<string, Date>();
  const lastSeen = new Map<string, Date>();
  const acc = new Map<string, { w: number; ws: number; questions: Set<string> }>();
  let delayedObs = 0;
  let delayedRecalled = 0;

  for (const a of ordered) {
    const prior = lastSeen.get(a.questionId);
    const isRepeat = firstSeen.has(a.questionId);
    if (!isRepeat) firstSeen.set(a.questionId, a.answeredAt);
    if (prior && (a.answeredAt.getTime() - prior.getTime()) / DAY >= config.delayedRecallDays) {
      delayedObs++;
      if (a.score >= 0.999) delayedRecalled++;
    }
    lastSeen.set(a.questionId, a.answeredAt);

    const ageDays = Math.max(0, (input.now.getTime() - a.answeredAt.getTime()) / DAY);
    const recency = Math.pow(0.5, ageDays / config.recencyHalfLifeDays);
    const difficulty = 0.8 + 0.1 * (Math.min(5, Math.max(1, a.difficulty)) - 1);
    const w = recency * difficulty * (isRepeat ? config.repeatAttemptWeight : 1) * (a.reviewed ? 1 : config.unreviewedContentWeight);
    for (const oid of a.objectiveIds) {
      if (!objectiveToDomain.has(oid)) continue;
      const cur = acc.get(oid) ?? { w: 0, ws: 0, questions: new Set<string>() };
      cur.w += w;
      cur.ws += w * clamp01(a.score);
      cur.questions.add(a.questionId);
      acc.set(oid, cur);
    }
  }

  // --- Drill rounds: extra mastery evidence for their objectives ---------------------------------
  for (const r of input.drillRounds ?? []) {
    if (r.total <= 0) continue;
    const ageDays = Math.max(0, (input.now.getTime() - r.finishedAt.getTime()) / DAY);
    const recency = Math.pow(0.5, ageDays / config.recencyHalfLifeDays);
    const w = recency * config.drillRoundWeight * Math.min(1, r.total / 10) * (r.reviewed ? 1 : config.unreviewedContentWeight);
    for (const oid of r.objectiveIds) {
      if (!objectiveToDomain.has(oid)) continue;
      const cur = acc.get(oid) ?? { w: 0, ws: 0, questions: new Set<string>() };
      cur.w += w;
      cur.ws += w * clamp01(r.correct / r.total);
      cur.questions.add(`drill:${r.roundId}`);
      acc.set(oid, cur);
    }
  }

  const objectives: ObjectiveMastery[] = [];
  for (const d of input.domains) {
    for (const oid of d.objectiveIds) {
      const a = acc.get(oid);
      // Beta(1,1) prior with strength 2 shrinks sparse evidence toward 0.5.
      const assessed = !!a && a.w >= config.minObjectiveEvidence && a.questions.size >= 2;
      objectives.push({
        objectiveId: oid,
        domainId: d.id,
        mastery: assessed && a ? (a.ws + 1) / (a.w + 2) : null,
        evidence: a?.w ?? 0,
        distinctQuestions: a?.questions.size ?? 0,
      });
    }
  }

  const domains: DomainResult[] = input.domains.map((d) => {
    const rows = objectives.filter((o) => o.domainId === d.id && o.mastery !== null);
    return {
      id: d.id,
      title: d.title,
      weight: d.weight,
      mastery: rows.length ? rows.reduce((s, o) => s + o.mastery!, 0) / rows.length : null,
      assessedObjectives: rows.length,
      totalObjectives: d.objectiveIds.length,
    };
  });

  const coverage = domains.reduce((s, d) => s + (d.totalObjectives ? (d.weight / totalDomainWeight) * (d.assessedObjectives / d.totalObjectives) : 0), 0);
  const assessedDomains = domains.filter((d) => d.mastery !== null);
  const masteryWeight = assessedDomains.reduce((s, d) => s + d.weight, 0);
  const mastery = masteryWeight > 0 ? assessedDomains.reduce((s, d) => s + d.weight * d.mastery!, 0) / masteryWeight : null;

  // --- Mock exams ------------------------------------------------------------------------------
  const counted = input.mockExams
    .filter((m) => m.questionCount > 0 && m.unseenCount / m.questionCount >= config.minMockUnseenShare)
    .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
    .slice(0, 3);
  const excludedMocks = input.mockExams.length - input.mockExams.filter((m) => m.questionCount > 0 && m.unseenCount / m.questionCount >= config.minMockUnseenShare).length;
  const mockWeights = [0.5, 0.3, 0.2].slice(0, counted.length);
  const mockWeightSum = mockWeights.reduce((s, w) => s + w, 0);
  const mock = counted.length ? counted.reduce((s, m, i) => s + mockWeights[i]! * clamp01(m.score), 0) / mockWeightSum : null;
  if (excludedMocks > 0) reasons.push(`${excludedMocks} mock exam(s) excluded because fewer than ${Math.round(config.minMockUnseenShare * 100)}% of their questions were new to you.`);

  // --- Retention -------------------------------------------------------------------------------
  const spaced = input.reviews.filter((r) => r.elapsedDays >= 1);
  const retentionObs = spaced.length + delayedObs;
  const retentionHits = spaced.filter((r) => r.recalled).length + delayedRecalled;
  const retention = retentionObs >= config.minRetentionObservations ? (retentionHits + 1) / (retentionObs + 2) : null;

  // --- Components ------------------------------------------------------------------------------
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const components: ComponentResult[] = [
    {
      key: "mastery",
      label: "Objective mastery",
      weight: config.weights.mastery,
      available: mastery !== null,
      value: mastery,
      detail: mastery === null ? "No objective has enough answered questions yet." : `Domain-weighted average across ${objectives.filter((o) => o.mastery !== null).length} assessed objectives.`,
    },
    {
      key: "mock",
      label: "Mock exam performance",
      weight: config.weights.mock,
      available: mock !== null,
      value: mock,
      detail: mock === null ? "No qualifying mock exam yet." : `Recency-weighted average of your last ${counted.length} qualifying mock exam(s).`,
    },
    {
      key: "retention",
      label: "Knowledge retention",
      weight: config.weights.retention,
      available: retention !== null,
      value: retention,
      detail:
        retention === null
          ? `Needs ${config.minRetentionObservations} spaced reviews or delayed re-tests (have ${retentionObs}).`
          : `${retentionHits} of ${retentionObs} spaced reviews and delayed re-tests recalled.`,
    },
    {
      key: "coverage",
      label: "Objective coverage",
      weight: config.weights.coverage,
      available: true,
      value: coverage,
      detail: `${pct(coverage)} of the exam, by domain weight, has enough evidence.`,
    },
  ];

  const distinctQuestions = firstSeen.size;
  const evidence = { distinctQuestions, attempts: input.attempts.length, countedMockExams: counted.length, retentionObservations: retentionObs, coverage };
  const objectivesSorted = objectives.filter((o) => o.mastery !== null).sort((a, b) => a.mastery! - b.mastery! || b.evidence - a.evidence);
  const weakestObjectives = objectivesSorted.slice(0, 5);
  const unassessedObjectiveIds = objectives.filter((o) => o.mastery === null).map((o) => o.objectiveId);

  // --- Insufficient evidence gate --------------------------------------------------------------
  if (distinctQuestions < config.minDistinctQuestions || coverage < config.minCoverage) {
    if (distinctQuestions < config.minDistinctQuestions) reasons.push(`You have answered ${distinctQuestions} distinct questions; at least ${config.minDistinctQuestions} are needed.`);
    if (coverage < config.minCoverage) reasons.push(`Evidence covers ${pct(coverage)} of the exam by weight; at least ${pct(config.minCoverage)} is needed.`);
    nextSteps.push("Answer practice questions across more objectives, starting with the most heavily weighted domains.");
    if (counted.length === 0) nextSteps.push("Take a diagnostic or mock exam when you have covered most of the objectives.");
    return { modelVersion: READINESS_MODEL_VERSION, status: "insufficient_evidence", score: null, level: "insufficient_evidence", confidence: "low", components, domains, objectives, weakestObjectives, unassessedObjectiveIds, reasons, nextSteps, evidence };
  }

  // --- Score: available components, renormalized; missing components cap the level -------------
  const available = components.filter((c) => c.available && c.value !== null);
  const wsum = available.reduce((s, c) => s + c.weight, 0);
  const score = Math.round((available.reduce((s, c) => s + c.weight * c.value!, 0) / wsum) * 100);

  const t = config.levelThresholds;
  let level: ReadinessLevel = score >= t.strong ? "strong_readiness" : score >= t.approaching ? "approaching_readiness" : score >= t.developing ? "developing_proficiency" : "building_foundations";
  const order: ReadinessLevel[] = ["building_foundations", "developing_proficiency", "approaching_readiness", "strong_readiness"];
  const cap = (max: ReadinessLevel, why: string) => {
    if (order.indexOf(level) > order.indexOf(max)) {
      level = max;
      reasons.push(why);
    }
  };
  if (counted.length === 0) cap("developing_proficiency", "Level capped at Developing proficiency until you complete a mock exam with mostly new questions.");
  if (counted.length < 2 || coverage < 0.9) cap("approaching_readiness", "Strong readiness requires at least two qualifying mock exams and evidence on 90% of the exam by weight.");
  if (retention === null) cap("approaching_readiness", "Strong readiness requires retention evidence from spaced reviews.");

  for (const c of components) if (!c.available) reasons.push(`${c.label} is not included yet: ${c.detail}`);

  const confidence: ReadinessReport["confidence"] =
    distinctQuestions >= 150 && counted.length >= 2 && coverage >= 0.9 && retention !== null ? "high" : distinctQuestions >= 60 && coverage >= 0.6 ? "medium" : "low";

  // Next steps: weakest heavily weighted domain first.
  const weakestDomain = domains
    .filter((d) => d.mastery !== null)
    .sort((a, b) => (1 - b.mastery!) * b.weight - (1 - a.mastery!) * a.weight)[0];
  if (weakestDomain) nextSteps.push(`Focus on ${weakestDomain.title} (${weakestDomain.weight}% of the exam, mastery ${pct(weakestDomain.mastery!)}).`);
  if (unassessedObjectiveIds.length) nextSteps.push(`Gather evidence on ${unassessedObjectiveIds.length} objective(s) with no assessment yet.`);
  if (counted.length === 0) nextSteps.push("Take a timed mock exam.");
  if (retention === null) nextSteps.push("Review flashcards regularly to build retention evidence.");

  return { modelVersion: READINESS_MODEL_VERSION, status: "estimated", score, level, confidence, components, domains, objectives, weakestObjectives, unassessedObjectiveIds, reasons, nextSteps, evidence };
}

export const LEVEL_LABELS: Record<ReadinessLevel, string> = {
  insufficient_evidence: "Insufficient evidence",
  building_foundations: "Building foundations",
  developing_proficiency: "Developing proficiency",
  approaching_readiness: "Approaching readiness",
  strong_readiness: "Strong readiness",
};
