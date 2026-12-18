import { LEVEL_LABELS, type ReadinessReport } from "@certforge/readiness-engine";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";

/** Explains the readiness estimate — or why there is none yet. Never shows a number without evidence. */
export function ReadinessSummary({ report }: { report: ReadinessReport }) {
  if (report.status === "insufficient_evidence") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{LEVEL_LABELS.insufficient_evidence}</Badge>
          <span className="text-xs text-text-3">model v{report.modelVersion}</span>
        </div>
        <ul className="flex flex-col gap-1 text-sm text-text-2">
          {report.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="border-t pt-2 text-xs text-text-3">
          Readiness combines objective mastery (35%), mock exams (30%), retention (20%) and coverage (15%), weighted by the exam&apos;s domain weights. It is a
          study-planning estimate, not a prediction of your exam score.
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <span className="tabular text-2xl font-semibold">{report.score}</span>
        <Badge tone={report.level === "strong_readiness" ? "success" : report.level === "approaching_readiness" ? "accent" : "neutral"}>{LEVEL_LABELS[report.level]}</Badge>
        <span className="text-xs text-text-3">confidence {report.confidence}</span>
      </div>
      <ul className="flex flex-col gap-2">
        {report.components.map((c) => (
          <li key={c.key} className="text-sm">
            <div className="flex justify-between">
              <span>
                {c.label} <span className="text-text-3">· {Math.round(c.weight * 100)}%</span>
              </span>
              <span className="tabular text-text-2">{c.value === null ? "—" : `${Math.round(c.value * 100)}%`}</span>
            </div>
            <ProgressBar value={c.value ?? 0} label={c.label} tone={c.available ? "accent" : "muted"} className="mt-1" />
          </li>
        ))}
      </ul>
    </div>
  );
}
