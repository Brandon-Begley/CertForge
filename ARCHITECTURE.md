# CertForge architecture

Status: Phase 0 complete; Phase 1 implemented (see `ROADMAP.md` for exactly what exists and what is untested). Sections describe the target design.

## 1. Shape of the system

CertForge is a **modular monolith** with one background worker (ADR-0001).

```
            browser / installed PWA
                     │  HTTPS (reverse proxy or Tailscale Serve terminates TLS)
                     ▼
 ┌────────────────────────────────────┐      ┌─────────────────────────────┐
 │ apps/web  (Next.js, Node runtime)  │      │ apps/worker (Node)          │
 │  • UI (React server components)    │      │  • pg-boss job handlers     │
 │  • server actions + REST /api/v1   │      │  • notification delivery    │
 │  • Better Auth (/api/auth/*)       │      │  • scheduled jobs (cron)    │
 │  • enqueues jobs                   │      │  • resource health checks   │
 └───────────────┬────────────────────┘      └──────────────┬──────────────┘
                 │      both use packages/* domain code     │
                 └───────────────┬───────────────────────────┘
                                 ▼
                       PostgreSQL (app data + pg-boss schema)
```

Default deployment = three containers: `web`, `worker`, `db` (plus a one-shot `migrate`). PostgreSQL is
not published on the host. Uploads and the encryption key live in a named volume (`certforge-data`).

## 2. Repository layout

```
apps/web                  Next.js app: routes, UI, server actions, REST API, auth wiring
apps/worker               pg-boss worker process
packages/core             config/env parsing, crypto (secret encryption), logging with redaction, shared types
packages/database         Prisma schema, migrations, generated client, typed data-access helpers
packages/schemas          Zod schemas for the certification pack format (source of truth) → JSON Schema
packages/certification-engine  pack loading, validation, integrity checks, archive safety, install/update planning
packages/readiness-engine pure readiness model (versioned), no I/O
certification-packs/      first-party packs (data only), e.g. comptia-network-plus/N10-009
docs/                     specs, ADRs, deployment and operations guides, generated JSON Schemas
scripts/                  dev DB, pack validation, schema export, backup helpers
tests/                    cross-package integration tests and fixtures (synthetic test pack, malicious archives)
```

Packages planned for later phases (created when they get real code, not before):
`assessment-engine` (grading, question selection), `study-planner`, `notification-engine` (+ providers in
`integrations/notifications/*`), `resource-engine`, `lab-engine`, `srs` (FSRS wrapper).

Dependency direction: `apps/* → packages/*`; pure engines depend only on `core` and `schemas`.
`database` is the only package that imports Prisma.

## 3. Domain model

### 3.1 Identity and administration
| Table | Purpose |
|---|---|
| `user`, `session`, `account`, `verification` | Better Auth tables. `user.role` ∈ `user`, `editor`, `admin`. Passwords hashed by Better Auth (scrypt). |
| `user_profile` | timezone, experience level, study days, daily minutes, theme, onboarding state, active enrollment |
| `prior_certification` | the learner's certification history (free text name + optional date) |
| `invite` | invite-only registration: SHA-256 hash of the token, intended role, expiry, single use |
| `app_setting` | key/value instance settings (registration policy, instance name, setup completion) |
| `audit_log` | sensitive admin actions: actor, action, target, sanitized metadata, IP, time |

### 3.2 Certification content (from packs)
| Table | Purpose |
|---|---|
| `certification_pack` | one row per **(pack id, exam code)**. Holds pack version, manifest JSON, checksum, enabled flag. A new exam code is a new row, so progress never silently crosses exam revisions. |
| `domain` | exam domains with weight (%) and order |
| `objective` | objectives and sub-objectives (`parent_id`), stable key (`1.4`), title, verification status |
| later: `lesson`, `question`, `question_choice`, `flashcard`, `resource`, `glossary_term`, `assessment_definition`, `lab_definition` | keyed by stable pack IDs; content revision + review status per item |

Pack updates upsert by stable key. Rows whose key disappears are marked `retired` (not deleted) so history
stays intact. See `docs/certification-pack-spec.md` §7.

### 3.3 Learner data (always scoped by `user_id`)
| Table | Purpose |
|---|---|
| `enrollment` | a user studying one certification row; optional target exam date; status |
| `objective_progress` | **learning progress** per objective: not started / in progress / completed (self-reported or from lessons) |
| `study_activity` | timestamped study events (minutes, kind, objective) → streaks, weekly activity, adherence |
| later: `question_attempt`, `assessment_session`, `flashcard_state`, `review_log`, `readiness_snapshot`, `note`, `bookmark` | **mastery evidence** and personal knowledge |

### 3.4 Notifications (Phase 4, designed now)
`notification_channel` (user's provider config, secrets encrypted), `notification_rule` (event → channel,
schedule, format), `notification` (in-app inbox), `notification_delivery` (one row per attempt, idempotency
key, sanitized result). Delivery runs in the worker via pg-boss; see `docs/notification-providers.md`.

## 4. Key flows

**First run.** If no admin exists, every route redirects to `/setup`, which asks for a username and password
(email optional). If `CERTFORGE_SETUP_TOKEN` is set, it also asks for that token (ADR-0008). Setup completes
atomically, sets registration to invite-only, and is never offered again.

**Registration.** `app_setting.registration_policy` ∈ `closed` (default), `invite`, `open`. Sign-up is
enforced server-side in a Better Auth `before` hook, not only hidden in the UI.

**Pack installation.** Packs in `certification-packs/` (bundled, read-only mount) or uploaded `.zip`
archives are validated by `certification-engine` (schema, referential integrity, file hashes, size limits,
path traversal, content sanitization). The engine produces an *install plan* (create / update / retire per
entity); `database` applies the plan in a single transaction.

**Readiness.** `readiness-engine` is a pure function `computeReadiness(evidence, model) → report`. The report
includes components, weights, confidence, the level, and reasons. With too little evidence it returns
`insufficient_evidence` and no percentage. Snapshots are stored for trend charts (Phase 3). See
`docs/readiness-model.md`.

## 5. Security model (summary — details in `SECURITY.md` and `docs/threat-model.md`)

- Authn: Better Auth sessions in `HttpOnly`, `Secure` (when HTTPS), `SameSite=Lax` cookies; built-in rate limits on auth routes.
- Authz: every server action / route calls `requireUser()` or `requireRole()`; queries filter by session user id.
- CSRF: server actions are POST-only with Origin checks (Next.js); Better Auth checks origin against `trustedOrigins`.
- XSS: React escaping; Markdown is rendered server-side and sanitized with an allowlist; strict CSP headers.
- Secrets: AES-256-GCM with a 32-byte key from `CERTFORGE_ENCRYPTION_KEY` or a key file generated on first
  start in the data volume (ADR-0007). Logs pass through a redactor.
- SSRF (Phase 4): outbound requests through one guarded client that resolves DNS, blocks private, loopback,
  link-local and metadata ranges unless an admin allowlist entry matches, and never follows redirects.
- Packs: data only, schema validated, sanitized, size limited; never executed.

## 6. Deployment

`docker-compose.yml` runs `db` (PostgreSQL 18), `migrate` (runs `prisma migrate deploy` and exits), `web`
and `worker`. Images are multi-arch (amd64/arm64). TLS is terminated by an existing reverse proxy
(Caddy/Traefik/NPM examples) or Tailscale Serve. See `docs/deployment.md`.

## 7. Testing strategy

| Layer | Tool | Where |
|---|---|---|
| Pure engines (readiness, validation, crypto, scheduling) | Vitest unit tests | `packages/*/src/*.test.ts` |
| Database + auth integration | Vitest + embedded PostgreSQL | `tests/integration` |
| UI flows (setup, onboarding, dashboard) | Playwright against a production build | `apps/web/e2e` |
| Pack validation incl. malicious archives | Vitest with fixtures | `tests/fixtures/packs` |
| Notifications (Phase 4) | mocked HTTP servers; never real third-party destinations in CI | |

CI (`.github/workflows/ci.yml`) runs typecheck, unit/integration tests, pack validation and E2E.
