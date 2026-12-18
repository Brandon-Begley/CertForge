# ADR-0009: Readiness model v1 is an explainable heuristic

Status: Accepted (2026-12-17)

## Decision
Readiness is a versioned, pure function with four components — objective mastery 35%, mock exam performance
30%, retention 20%, coverage 15% — aggregated with the pack's domain weights and gated by evidence thresholds.
It reports components, confidence and reasons, and returns *insufficient evidence* rather than a number when
thresholds are not met. It is labelled a study-planning estimate, never a pass probability, and never
converted to a vendor's scaled score. Details: `docs/readiness-model.md`.

## Consequences
+ Testable and explainable; weights are configuration, not code.
− The weights are not empirically validated. Future versions can be calibrated against opt-in, local-only
  outcome data; the model version is stored with each snapshot so trends stay comparable.
