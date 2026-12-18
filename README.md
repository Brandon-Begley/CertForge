# CertForge

A self-hosted, open-source study platform for IT certifications. You run it on your own hardware for
yourself, your household or a small team. Certifications come as **packs** of declarative data. CompTIA
Network+ (N10-009) is the first.

> **Project status: early (v0.1.0, unreleased).** Accounts, onboarding, the dashboard, objective tracking,
> study logging, administration and the pack system work and are tested. **There is no study content
> yet**: no lessons, practice questions or flashcards. The Network+ objective titles still need checking
> against CompTIA's official document. See [ROADMAP.md](ROADMAP.md) for exactly what exists.

CertForge is independent and not affiliated with or endorsed by CompTIA or any certification vendor.

## What it does today

- Simple first-run setup (create the admin with a username and password; no default password), invite-only or open registration
- Onboarding that orders objectives for beginners or experienced learners
- A dashboard with exam countdown, daily goal, streak, activity chart, domain progress and an honest
  readiness estimate (shown as "insufficient evidence" until there is real practice data)
- Per-objective progress and study-time logging, per user and isolated between users
- Administration: users, registration, invites, certification packs, health and audit log
- A dark design built for long study sessions, a phone layout with a bottom bar, keyboard and screen-reader support
- No telemetry. The only outbound request is the pack catalog, and only when an administrator opens
  "Add a certification" (can be turned off)

## Run it

Docker Compose (see [docs/deployment.md](docs/deployment.md); smoke-tested on amd64, not yet on
arm64):

```bash
cp .env.example .env    # set CERTFORGE_URL, BETTER_AUTH_SECRET, POSTGRES_PASSWORD
docker compose up -d --build
# then open CERTFORGE_URL and create the administrator (username + password)
```

## Develop

Requires Node 26 and pnpm 12. PostgreSQL comes embedded for development, so you don't need Docker.

```bash
pnpm install
cp .env.example .env          # then set BETTER_AUTH_SECRET and CERTFORGE_URL=http://localhost:3000
pnpm dev:db                   # PostgreSQL 18 on 127.0.0.1:54329 (keep running)
pnpm db:deploy                # apply migrations
pnpm dev                      # web on http://localhost:3000; open it to create the admin
pnpm dev:worker               # optional: background jobs
```

Checks: `pnpm typecheck`, `pnpm test` (unit and integration), `pnpm packs:validate`, and
`pnpm --filter @certforge/web build && pnpm test:e2e` (Playwright against the production build on a
throwaway database).

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): system design and the decisions in [docs/adr](docs/adr)
- [docs/certification-pack-spec.md](docs/certification-pack-spec.md): writing a certification pack
- [docs/readiness-model.md](docs/readiness-model.md): how readiness is estimated, and its limits
- [docs/design-system.md](docs/design-system.md), [docs/threat-model.md](docs/threat-model.md),
  [docs/backup-restore.md](docs/backup-restore.md), [docs/upgrading.md](docs/upgrading.md)
- [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md)

## Licence

Code: AGPL-3.0-only ([LICENSE](LICENSE)). Original pack content: CC BY-SA 4.0 (proposed, pending the
owner's decision); see [docs/licensing.md](docs/licensing.md).
