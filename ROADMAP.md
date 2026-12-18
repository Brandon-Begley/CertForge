# Roadmap

What exists today and what doesn't. ✅ means implemented **and** exercised by tests or a real run. ⚠️ means
written but not yet run in its real environment. ☐ means not started.

Last updated: 2026-12-18 (v0.1.0, unreleased).

## Phase 0: Foundations ✅

- ✅ Architecture (`ARCHITECTURE.md`), ADRs 0001–0012
- ✅ Database schema and migrations (Prisma 7, PostgreSQL 18)
- ✅ Certification pack format v1: Zod schemas, generated JSON Schema, validator, installer, spec
- ✅ Readiness model v1: pure function, 11 unit tests, documented
- ✅ Notification provider interface (implemented in Phase 4, see below)
- ✅ Design system: tokens, contrast-checked palette, components
- ✅ Testing strategy: Vitest unit and integration tests with embedded PostgreSQL; Playwright E2E against
  the production build
- ✅ Code licence AGPL-3.0-only; repository public on GitHub (2026-12-18)
- ✅ Content licence CC BY-SA 4.0 for original pack content, owner decision 2026-12-18 ([ADR-0006](docs/adr/0006-licensing.md))

## Phase 1: Usable core ✅ (with the caveats below)

- ✅ First-run setup with a one-time token; no default admin
- ✅ Sign-in by username or email; per-IP and per-account throttling; sign-out
- ✅ Registration policy (closed, invite-only, open) and single-use invites
- ✅ Onboarding: certification, experience level, prior certifications (tap to select, or "None yet"),
  exam date, schedule, timezone,
  reminder preferences (stored only)
- ✅ Responsive app shell: collapsible sidebar, mobile bottom bar, dark design (2026-12-18 redesign)
- ✅ Dashboard: exam countdown, today's minutes against the goal, streak, objectives completed, 14-day
  activity chart with table view, readiness (honestly "insufficient evidence"), domain progress, next
  objective
- ✅ Learn: objective list by domain, per-objective status (not started, in progress, completed),
  manual study-time logging, and automatic tracking of active minutes on lessons and practice (plus a
  video's length when it is ticked as watched)
- ✅ Certifications: browse packs, enrol, switch the active certification, set the exam date
- ✅ Settings: profile, schedule, reminder preferences, password change, theme
- ✅ Administration: health overview, users (create, role, suspend, reset password), registration and
  invites, packs (sync bundled, upload a zip, enable/disable, coverage report), audit log
- ✅ Offline admin recovery script (`pnpm admin:recover`)
- ✅ Background worker: pg-boss, heartbeat, bundled pack sync, session clean-up (run against the dev
  database; bundled into one file)
- ⚠️ Docker images and `docker-compose.yml`: built and smoke-tested on **amd64** in a Proxmox LXC
  (migrations, setup gate, health, worker pack sync, restart). arm64 not built; the migrate image is
  large (2.5 GB) and should be slimmed
- ⚠️ GitHub Actions CI: written; the repository is now public, so it runs on push (see the Actions tab)
- ✅ **Network+ N10-009 pack:** exam facts and domain weights verified against CompTIA's certification
  page (2026-12-17); all 25 objective titles verified word for word against the official N10-009 exam
  objectives (V9, document version 6.0) on 2026-12-18.

## Phase 2: Study content and practice ☐

- ✅ Curated resource links per objective, with watched tracking (Network+: 88 free videos)
- ✅ Lesson reader (sanitised Markdown) with "read" tracking; glossary (204 terms, in search and on each objective)
- ✅ Question engine for all six question types, with explanations; answers never sent before submitting
- ✅ Practice by objective or domain (missed questions first); attempts feed the readiness estimate; practice history page
- ☐ Content review workflow (draft → in review → reviewed, with a named reviewer)
- ◐ Network+ content: 25 original lessons and 150 questions, **drafted by AI and labelled so**; answer keys
  checked by a second AI pass (6 fixes, no wrong keys). Still needs review by a person before any item
  is marked `reviewed`.

- ✅ Pack catalog: "Add a certification" with one-click, checksum-verified installs (`pnpm packs:catalog`)

## Phase 3: Assessment and readiness ☐

- ✅ Timed mock exams (domain-weighted selection, unseen-first, auto hand-in, resumable, feed readiness). A separate diagnostic exam is still ☐.
- ✅ Flashcards with spaced repetition (FSRS-7 via ts-fsrs): 250 pack cards (AI-drafted, AI fact-checked, reviewed by the maintainer), your own cards, daily new-card limit, feeds the retention component of readiness
- ✅ Readiness from real evidence, with a trend chart (replayed from the evidence each day had, so no stored snapshots and no gaps)
- ✅ Personal study plan from exam date, study days, domain weights and weak areas, with a pace check

## Phase 4: Notifications ✅ (with the caveats below)

- ✅ In-app inbox with a bell; daily reminder, weekly summary and exam countdown at the learner's local time
- ✅ Providers: Web Push, email (admin SMTP), ntfy, Discord, Slack, Telegram, Gotify, signed webhook
- ✅ SSRF-safe outbound HTTP (private ranges refused unless an admin allows the host), encrypted
  credentials, delivery log, test sends, admin delivery stats
- ⚠️ Web Push and SMTP delivery are unit-tested with fakes and the webhook path is tested end to end
  against a local receiver; real push services and a real SMTP server have not been exercised by tests
- ☐ Teams, Matrix; quiet hours
- ◐ PWA: installable (manifest, icons, service worker for push); ☐ offline shell

## Phase 5: Labs and interactive practice ☐

- ☐ Built-in lab types (subnetting, port and protocol matching, OSI placement, CLI output reading)

## Phase 6: Identity and operations ☐

- ☐ OIDC sign-in (Authentik, Keycloak, Authelia), 2FA
- ☐ Data export (per-user JSON), account deletion, admin backup helper
- ☐ Published multi-arch images

## Phase 7: Community packs ☐

- ☐ Pack authoring guide and template repository; signed packs; a second certification
