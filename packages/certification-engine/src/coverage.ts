/** Per-objective content coverage, used by admins and the pack README to show gaps honestly. */
import type { ParsedPack } from "./validate";

export interface ObjectiveCoverage {
  objectiveId: string;
  title: string;
  domainId: string;
  verified: boolean;
  lessons: number;
  questions: number;
  reviewedQuestions: number;
  flashcards: number;
  resources: number;
  labs: number;
  glossaryTerms: number;
  gaps: string[];
}

export interface CoverageReport {
  totals: { objectives: number; lessons: number; questions: number; reviewedQuestions: number; flashcards: number; resources: number; labs: number; glossaryTerms: number; assessments: number };
  objectives: ObjectiveCoverage[];
  objectivesWithoutContent: number;
}

export function coverageReport(pack: ParsedPack): CoverageReport {
  const qObj = pack.questions.map((q) => q.objectiveIds);
  const reviewedQ = pack.questions.filter((q) => q.reviewStatus === "reviewed").map((q) => q.objectiveIds);
  const rows: ObjectiveCoverage[] = [];
  for (const d of pack.objectives.domains) {
    for (const o of d.objectives) {
      const ids = [o.id, ...o.children.map((c) => c.id)];
      const any = (lists: string[][]) => lists.filter((l) => l.some((x) => ids.includes(x))).length;
      const row: ObjectiveCoverage = {
        objectiveId: o.id,
        title: o.title,
        domainId: d.id,
        verified: o.verification.status === "verified",
        lessons: any(pack.lessons.map((l) => l.objectiveIds)),
        questions: any(qObj),
        reviewedQuestions: any(reviewedQ),
        flashcards: any(pack.flashcards.map((f) => f.objectiveIds)),
        resources: any(pack.resources.map((r) => r.objectiveIds)),
        labs: any(pack.labs.map((l) => l.objectiveIds)),
        glossaryTerms: any(pack.glossary.map((g) => g.objectiveIds)),
        gaps: [],
      };
      if (!row.verified) row.gaps.push("objective title unverified");
      if (row.lessons === 0) row.gaps.push("no lesson");
      if (row.questions === 0) row.gaps.push("no questions");
      else if (row.reviewedQuestions === 0) row.gaps.push("no reviewed questions");
      if (row.flashcards === 0) row.gaps.push("no flashcards");
      if (row.resources === 0) row.gaps.push("no resources");
      rows.push(row);
    }
  }
  return {
    totals: {
      objectives: rows.length,
      lessons: pack.lessons.length,
      questions: pack.questions.length,
      reviewedQuestions: pack.questions.filter((q) => q.reviewStatus === "reviewed").length,
      flashcards: pack.flashcards.length,
      resources: pack.resources.length,
      labs: pack.labs.length,
      glossaryTerms: pack.glossary.length,
      assessments: pack.assessments.length,
    },
    objectives: rows,
    objectivesWithoutContent: rows.filter((r) => r.lessons + r.questions + r.flashcards + r.resources + r.labs === 0).length,
  };
}
