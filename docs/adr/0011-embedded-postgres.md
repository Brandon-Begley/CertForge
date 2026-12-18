# ADR-0011: Embedded PostgreSQL for local development and tests

Status: Accepted (2026-12-17)

## Context
Contributors (and the maintainer's Windows workstation) may not have Docker. Integration tests need a real
PostgreSQL, not SQLite, because pg-boss, JSON operators and transactional semantics must match production.

## Decision
`scripts/dev-db.ts` and the integration test setup use the `embedded-postgres` package (dev dependency only),
which downloads platform PostgreSQL binaries into `node_modules`. Data lives in `.dev-data/` (git-ignored).
Docker Compose remains the supported production path. `DATABASE_URL` may point at any PostgreSQL instead.

## Consequences
+ `pnpm install && pnpm dev:db && pnpm dev` works without Docker.
− `embedded-postgres` versions are published with `-beta` tags; it is never used in production images.
