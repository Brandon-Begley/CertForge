# ADR-0003: PostgreSQL + Prisma 7 with the pg driver adapter

Status: Accepted (2026-12-17)

## Context
PostgreSQL is required (pg-boss, JSON columns, robust transactions). Prisma was requested. As of
2026-12-17 npm's `latest` tag for `prisma` points to `8.0.0-rc.45`, a release candidate; the newest stable
release is 7.10.1, and Better Auth's peer range is `prisma ^5 || ^6 || ^7`.

## Decision
Use Prisma ORM 7.10.x (stable) with the TypeScript `prisma-client` generator, `prisma.config.ts`, and the
`@prisma/adapter-pg` driver adapter. Migrations are SQL files committed in `packages/database/prisma/migrations`
and applied with `prisma migrate deploy` by a one-shot `migrate` container.

## Consequences
+ No Rust query engine binary; works on amd64 and arm64.
+ Parameterized queries by default.
− Revisit Prisma 8 once it is stable and Better Auth supports it.
