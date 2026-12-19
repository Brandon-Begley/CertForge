# Readiness model v1.0.0

CertForge's readiness figure is a **study-planning estimate**. It is not a prediction of your exam score,
not a pass probability, and never converted to a vendor's scaled score. The code is a pure function in
`packages/readiness-engine/src/model.ts` with unit tests. Decision: [ADR-0009](adr/0009-readiness-model.md).

> **Status:** the model is implemented and tested. Phase 1 has no practice questions, mock exams or
> flashcards yet, so every learner currently sees **Insufficient evidence**. That is the correct output,
> not a placeholder. Inputs arrive with the practice features in Phases 2–3.

## Components

| Component | Weight | Evidence |
|---|---|---|
| Objective mastery | 35% | Answered practice questions, per objective |
| Mock exam performance | 30% | Last three *qualifying* mock exams, weighted 0.5 / 0.3 / 0.2 |
| Knowledge retention | 20% | Spaced flashcard reviews, plus questions re-answered 7 or more days later |
| Coverage | 15% | Share of the exam, by domain weight, with enough evidence |

Components that have no evidence yet are left out and the remaining weights are renormalised. Missing
components also **cap the level** (below), so a high score built on thin evidence cannot show as "strong".

## How mastery is estimated

For each answer, weight = recency × difficulty × repeat × review, where:

- **Recency:** half-life of 30 days (`0.5^(age/30)`).
- **Difficulty:** 0.8 for difficulty 1 up to 1.2 for difficulty 5.
- **Repeat:** the second and later attempts at the same question count 0.3, so memorising answers adds
  little evidence.
- **Review:** questions not marked `reviewed` in the pack count 0.5.

**Drill rounds** (model 1.1) also count toward the objectives a drill covers: one round of 10 problems
weighs as much as one fresh question (shorter rounds count proportionally), with the same recency half-life;
fact drills nobody has reviewed count 0.5, and calculated drills (subnetting, command output, firewall rules)
count as reviewed. Each round counts as one piece of evidence toward the 2-distinct rule below. Rounds never
count toward the 25-question or coverage minimums, so drills alone cannot unlock a score.

An objective is *assessed* once it has at least 2.0 total weight from at least 2 distinct questions.
Mastery = (weighted correct + 1) / (weight + 2): a Beta(1,1) prior that pulls sparse evidence toward 50%.
Domain mastery is the mean across assessed objectives, and overall mastery is weighted by the exam's domain
weights.

A mock exam *qualifies* only if at least 50% of its questions were new to you. Retaking the same mock
doesn't inflate readiness, and excluded mocks are listed in the explanation.

## Insufficient evidence

No score is shown until **both** of these hold:

- at least **25 distinct questions** answered, and
- evidence on at least **30% of the exam by weight**.

## Levels and caps

| Score | Level |
|---|---|
| under 50 | Building foundations |
| 50–69 | Developing proficiency |
| 70–81 | Approaching readiness |
| 82+ | Strong readiness |

Caps:

- With no qualifying mock exam, the level is at most *Developing proficiency*.
- *Strong readiness* also requires two or more qualifying mocks, evidence on 90% or more of the exam, and
  retention evidence.

**Confidence** is *high* only with 150 or more distinct questions, two or more qualifying mocks, 90% or
more coverage and retention data. It is *medium* from 60 questions and 60% coverage, and *low* otherwise.

## Explanations

Every report includes the component values and what each was based on, per-domain mastery, the weakest
objectives, unassessed objectives, the reasons for any cap or exclusion, and concrete next steps. The model
version is stored with each future snapshot, so trends are compared like for like.

## Known limitations

The weights and thresholds are reasoned defaults and have **not been validated empirically**. A later
version can be calibrated against local, opt-in outcome data ("I passed / didn't pass") without sending
anything off the instance.
