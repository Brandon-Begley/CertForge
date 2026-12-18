# CLAUDE.md — CertForge project rules

Permanent requirements, constraints and conventions for anyone (human or AI) working on this repo.
Read `ARCHITECTURE.md` and `ROADMAP.md` before starting work. Record significant decisions as ADRs in `docs/adr/`.

## What CertForge is

An open-source (AGPL-3.0, see ADR-0006), self-hosted, multi-user certification learning platform.
CompTIA Network+ N10-009 is the first supported certification, but **the core is certification-agnostic**:
everything certification-specific lives in declarative, versioned certification packs (`certification-packs/`).

## Non-negotiables

- **Honesty over appearance.** No fake statistics, placeholder dashboards, mock data presented as real, or
  buttons that do nothing. Every number shown is computed from real user data. When there is not enough
  data, show an empty state or "Insufficient evidence", never an invented value.
- **Do not claim work is complete when it is only scaffolded.** Keep `ROADMAP.md` status honest:
  `done` means implemented, tested and exercised end to end.
- **No fabricated content.** Never invent resource titles, URLs, citations, exam facts or review status.
  Facts about an exam must be verified against the vendor. Unverified facts are marked `unverified` in the pack.
- **No exam dumps, no copied commercial question banks, no scraped copyrighted material.**
  Built-in questions are original. Questions are never marked `reviewed` unless a human review happened.
- **No core dependency on a vendor.** No `if (vendor === "CompTIA")` in application code. Exam weights,
  durations, objective IDs etc. come from the pack.
- **No telemetry, no mandatory cloud services, no paid APIs.** AI features are optional and off by default.
- **No hardcoded secrets, personal data, hostnames or IP addresses.** Use `.env` / settings.
- **Security is a feature.** Server-side authorization on every query; users only ever see their own data.
  Answer keys never reach the client before submission. Provider credentials are encrypted at rest and never
  returned to the browser or written to logs.
- **Do not publish anything** (git push, container images, registry entries) without the owner's explicit approval.

## Architecture constraints

- Modular monolith: `apps/web` (Next.js) + `apps/worker` (pg-boss jobs) + PostgreSQL. Nothing else is required.
- Domain logic lives in `packages/*` as framework-free TypeScript with unit tests. `apps/web` is a thin layer
  of routes, server actions and UI that calls into packages.
- Pure engines (readiness, scheduling, grading, pack validation) must not import Prisma or Next.js;
  they take plain data in and return plain data out.
- Database access goes through `@certforge/database`. Every query that touches learner data filters by the
  authenticated `userId` obtained server-side — never from client input.
- Certification packs are **data only**. Never execute code from a pack.
- New notification providers implement the interface in `docs/notification-providers.md` and must not require
  changes in the planner, assessment or readiness code.
- Learning progress (lessons read, videos watched) and demonstrated mastery (assessment evidence) are separate
  concepts and stored separately. Reading never sets mastery.
- Progress from different exam revisions (exam codes) is never merged silently.

## Tooling (pinned on purpose, see ADRs)

- Node 26 LTS, pnpm 12, TypeScript 6.0 (TS 7 lacks the JS compiler API Next.js needs — ADR-0010).
- Next.js 16 App Router, React 19, Tailwind CSS 4, shadcn/ui-style components in `apps/web/src/components/ui`.
- Prisma 7 with `@prisma/adapter-pg` (ADR-0003). Better Auth for authentication (ADR-0002).
- pg-boss for jobs (ADR-0004). Zod 4 is the source of truth for pack schemas; JSON Schema is generated from it.
- Vitest for unit/integration tests, Playwright for E2E. Local dev/test DB uses `embedded-postgres` (ADR-0011).

- Next.js 16 differs from older versions (e.g. `proxy.ts` replaces `middleware.ts`). Read the docs bundled in
  `apps/web/node_modules/next/dist/docs/` before using an unfamiliar API.
- Telemetry is disabled everywhere: `NEXT_TELEMETRY_DISABLED=1` in scripts and images, Better Auth `telemetry: { enabled: false }`.

## Conventions

- TypeScript strict mode, ES modules, no `any` without a comment explaining why.
- File names: `kebab-case.ts`; React components `PascalCase` exports in `kebab-case.tsx` files.
- Server-only modules import `server-only`. Server actions validate input with Zod and re-check authorization.
- Use `Result`-style returns for expected failures in engines; throw only for programmer errors.
- Dates: store UTC (`timestamptz`); compute day boundaries in the user's IANA timezone.
- IDs: database rows use cuid2-style strings; pack content uses stable, human-readable IDs (`1.4`, `npq-0001`).
- Tests sit next to code as `*.test.ts`; cross-package integration tests go in `tests/`.
- Commit messages: imperative mood, explain why. Do not commit `.env`, keys or `.dev-data/`.

- After changing `schema.prisma`: `pnpm db:migrate --name <change>` then `pnpm db:generate` (Prisma 7's
  `migrate dev` does not regenerate the client).

## Design preferences (see `docs/design-system.md`)

- "Night study" (owner-approved redesign, 2026-12-18): near-black surfaces, royal blue for actions and
  navigation, violet as the second accent, Roboto, Lucide icons, rounded-full buttons, 16px card radius.
- Saturated colour only for actions, navigation, selection and meaningful content; gradients only on the
  featured card, logo and domain thumbnails. No glassmorphism, neon or glow.
- Every screen needs loading, empty, error and success states. Keyboard accessible, WCAG AA contrast
  (measure it; the numbers are in docs/design-system.md), 44px touch targets.
- Light and dark themes are first class.

## Workflow

1. Read ROADMAP.md, pick the next unchecked item in the current phase.
2. Implement with tests. Run `pnpm typecheck && pnpm test` (and, for UI/auth flows,
   `pnpm --filter @certforge/web build && pnpm test:e2e`, which runs the standalone build on a throwaway database).
3. Run the app and look at the result before calling anything done.
4. Update ROADMAP.md honestly, and docs/ADRs when behaviour or decisions change.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev:db` | Embedded PostgreSQL 18 on 127.0.0.1:54329 (leave running) |
| `pnpm dev` / `pnpm dev:worker` | Web (127.0.0.1:3000; first visit creates the admin) / worker |
| `pnpm db:migrate --name x` then `pnpm db:generate` | New migration, then regenerate the client (migrate does not generate) |
| `pnpm test` | Vitest unit + integration (integration tests start their own embedded PostgreSQL) |
| `pnpm test:e2e` | Playwright against `apps/web/.next/standalone` (build first) |
| `pnpm packs:validate` / `packs:hash <dir>` / `packs:schemas [--check]` | Pack tooling |
| `pnpm admin:recover <user> [--make-admin] [--unban]` | Offline account recovery (prints a temporary password) |

Machine-specific notes (local paths, tooling quirks) belong in `CLAUDE.local.md`, which is git-ignored.
