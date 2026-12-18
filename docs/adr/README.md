# Architecture decision records

Format: context → decision → consequences. Status is one of Proposed, Accepted, Superseded.
Decisions marked **Owner decision needed** affect licensing, security, identity or infrastructure and must be
confirmed by the project owner before public release.

| # | Title | Status |
|---|---|---|
| 0001 | Modular monolith with one background worker | Accepted |
| 0002 | Better Auth instead of Auth.js | Accepted |
| 0003 | PostgreSQL + Prisma 7 with the pg driver adapter | Accepted |
| 0004 | pg-boss for background jobs | Accepted |
| 0005 | Certification packs are declarative data validated by Zod-generated schemas | Accepted |
| 0006 | Licensing: AGPL-3.0 code, separately licensed content | Accepted (code AGPL-3.0-only, content CC BY-SA 4.0, DCO) |
| 0007 | Encrypting integration secrets at rest | Accepted |
| 0008 | First-run setup (optional token) | Accepted, revised 2026-12-17 |
| 0009 | Readiness model v1 is an explainable heuristic | Accepted |
| 0010 | Pin TypeScript 6.0 | Accepted |
| 0011 | Embedded PostgreSQL for local development and tests | Accepted |
| 0012 | Sign-in throttling per IP and per account | Accepted |
