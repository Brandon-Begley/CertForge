# ADR-0001: Modular monolith with one background worker

Status: Accepted (2026-12-17)

## Context
Self-hosters want few moving parts. Features such as notifications, resource health checks and readiness
snapshots need background processing that must not block requests and must survive restarts.

## Decision
One Next.js application (`apps/web`) and one worker process (`apps/worker`) share domain packages and one
PostgreSQL database. No microservices, no Redis, no message broker. Module boundaries are enforced by
package boundaries (`packages/*`), not network boundaries.

## Consequences
+ Three containers in the default deployment; easy backups (one database plus one data volume).
+ Domain code is testable without HTTP.
− Web and worker must be deployed at the same version (they share the schema). Compose pins one image tag for both.
− Scaling horizontally needs care with scheduled jobs; pg-boss handles singleton scheduling.
