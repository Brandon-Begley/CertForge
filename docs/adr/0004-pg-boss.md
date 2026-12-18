# ADR-0004: pg-boss for background jobs

Status: Accepted (2026-12-17)

## Decision
Use pg-boss (12.x) on the existing PostgreSQL database for queues, retries with exponential backoff,
singleton/debounced jobs, cron schedules and dead-letter queues. The web app only *sends* jobs; the worker
*works* them.

## Consequences
+ No extra infrastructure; jobs are transactional with app data and survive restarts.
+ Built-in retry, backoff, expiry, and dead-letter support map directly to notification reliability needs.
− Throughput is bounded by PostgreSQL, which is far above what a self-hosted learning platform needs.
