# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versioning: [SemVer](https://semver.org/).

## Unreleased: redesign prototype

- **Redesign preview at `/preview`** (signed-in only; the rest of the app keeps the current look until the design is approved). Dark "night study" look: royal blue and violet on near-black, Roboto (OFL), Lucide icons.
  - Home with a layered "continue studying" card, today's plan (lesson, video, practice for the objective you are on), domain cards, recommended links, recent activity, and a side column with the readiness gauge, exam countdown, study heatmap, weakest domains and your schedule.
  - Certification page with Overview, Curriculum (status per objective, including "needs review" below 60% practice mastery), Practice, Resources and Progress tabs.
  - Practice sets: 5, 10 or 20 questions, answered in a full-screen view with a question navigator, flags and an elapsed-time clock, then graded together with a results page (score, by-domain results, explanations, what to study next). Uses the existing grading; skipped questions are not recorded.
  - Progress page: readiness and course-completion gauges (labelled separately), how readiness is worked out, domain mastery, practice accuracy by day, study time per week, a six-month activity heatmap and weakest objectives.
  - Search across objectives, lessons and resources; a desktop sidebar that collapses to icons; a blue bottom bar on phones.
- Answer inputs moved to a shared component used by both practice pages.

## [Unreleased] – 0.1.0

### Added
- Onboarding: prior certifications are picked from a list (with "None yet"); typing is only for unlisted ones.

### Changed (practice)
- Ordering questions: drag items into place (mouse, touch, or keyboard with screen-reader announcements);
  the up/down buttons remain. Uses dnd-kit (MIT).

### Added (pack catalog)
- **Add a certification** (Administration): lists packs from a catalog with what each contains and how
  much is reviewed, and installs or updates one with a click. Downloads are checksum-verified and then
  validated like uploads; tampered archives are refused and audited.
- `pnpm packs:catalog` builds a catalog (deterministic archives plus `catalog/index.json`); the repository
  ships one for the bundled packs. `CERTFORGE_CATALOG_URL` selects another catalog or turns it off.
- Licence decided: AGPL-3.0-only for code.

### Added (lessons and practice)
- Lesson reader: sanitised Markdown lessons per objective, "Mark as read", and an "updated since you read
  it" note when a lesson's revision changes.
- Practice: all six question types (single and multiple choice, true/false, matching, ordering,
  fill-in-the-blank), graded on the server; answers and explanations are only sent after you answer.
  Missed questions come back first. New Practice section in the navigation.
- Practice answers now feed the readiness estimate (unreviewed questions at reduced weight).
- Pack format: new `origin` value `ai_generated` (AI-drafted, not yet edited by a person), also on lessons.
- Network+ pack 0.3.1: 25 lessons and 150 questions, drafted by AI and labelled as such; not yet reviewed
  by a person.

### Fixed
- Local development, test and E2E databases are now created as UTF-8 (on Windows they defaulted to
  WIN1252 and rejected lesson text). Docker deployments were unaffected.

### Added (study material)
- Study material per objective: packs' `resources.json` is now installed (new tables `pack_resource`,
  `resource_objective`, `resource_progress`) and shown on each objective with a "watched" checkbox;
  course-wide material appears at the top of Study. Watching something starts the objective, never
  completes it.
- Network+ pack 0.2.0: 88 links to Professor Messer's free N10-009 videos, mapped to all 25 objectives.
  Every link was opened on 2026-12-17 and its page title matched the video name.

### Changed
- Visual identity "study notebook": warm paper, ink text, forest-green accent, highlighter yellow for the
  active section and selections, Fraunces serif headings, ruled-paper backgrounds, new tick-and-highlighter
  logo. Re-validated colour contrast and chart palette. (Replaces a navy/terminal look that was too close
  to the owner's personal site.)
- Navigation renamed and explained: Today, Study, Certifications, Settings, Admin, each with a one-line
  description; every page states its purpose; a dismissible "How CertForge works" guide on Today.
- Onboarding is a five-step wizard (certification, experience, certifications held, schedule, plan
  summary) with a progress bar, Back/Next and an editable summary.
- Dashboard opens with a greeting and a "Start/Continue" button for the next objective.
- First-run setup asks only for a username, password and confirmation (email optional) instead of a
  token from the server log. The token is now opt-in via `CERTFORGE_SETUP_TOKEN`. New instances start with
  invite-only registration; the site name stays "CertForge" for now.
- Phase 0 foundations: architecture, ADRs 0001–0012, database schema, certification pack format v1 with
  validator and installer, readiness model v1, design system, notification provider design.
- Phase 1: setup wizard, sign-in with per-IP and per-account throttling, registration
  policy and invites, onboarding, dashboard, objective tracking and study logging, certifications,
  settings, administration (users, registration, packs, audit log), offline account recovery script,
  background worker.
- CompTIA Network+ N10-009 pack: exam facts and domain weights verified, objective titles **unverified**,
  no study content yet.
- Docker images, Compose file and CI workflow (written; not yet run).

### Fixed
- Forms no longer clear the user's answers when the server returns a validation error (onboarding, setup,
  registration, settings, admin create-user).
