# CertForge

A self-hosted, open-source study platform for IT certifications. You run it on your own hardware for
yourself, your household or a small team. Certifications come as **packs** of declarative data. Nine ship with it,
shelved by vendor:

- **CompTIA:** Network+ (N10-009), A+ Core 1 (220-1201), A+ Core 2 (220-1202), Security+ (SY0-801)
- **Cisco:** CCNA (200-301 v2.0, the version that launches 2027-02-03)
- **Microsoft:** Azure Fundamentals (AZ-900), Azure Administrator (AZ-104)
- **AWS:** Cloud Practitioner (CLF-C02), Solutions Architect – Associate (SAA-C03)

> **Project status: early (v0.1.0, unreleased).** Accounts, onboarding, study tracking, lessons, practice,
> mock exams, flashcards, drills, study plans, progress, notifications, administration and the pack system
> work and are tested. Pack content is **drafted by AI and checked by a second AI pass** (reports in
> [docs/content-checks](docs/content-checks)). The CompTIA packs have also been **reviewed by the maintainer**;
> the Cisco, Microsoft and AWS packs (added 2026-12-19) have **not yet been reviewed by a person** and say so in
> the app. Objective titles are copied word for word from each vendor's official outline. See [ROADMAP.md](ROADMAP.md) for exactly what exists.

CertForge is independent and not affiliated with or endorsed by CompTIA or any certification vendor.

## What it does today

- Simple first-run setup (create the admin with a username and password; no default password), invite-only or open registration
- Onboarding that orders objectives for beginners or experienced learners
- A dashboard with exam countdown, daily goal, streak, activity chart, domain progress and an honest
  readiness estimate (shown as "insufficient evidence" until there is real practice data)
- Lessons, curated free videos and practice questions (practice sets and quick practice) for every
  Network+ objective
- Automatic study tracking: active minutes on lessons and practice count on their own, plus manual logging
  for study done elsewhere; everything is per user and isolated between users
- Reminders (daily, weekly summary, exam countdown) in an in-app inbox and, if you choose, by browser push,
  email, ntfy, Discord, Slack, Telegram, Gotify or webhook
- Administration: users, registration, invites, certification packs, health and audit log
- A dark design built for long study sessions, a phone layout with a bottom bar, keyboard and screen-reader support
- No telemetry. Outbound requests happen only for the pack catalog (when an administrator opens
  "Add a certification"; can be turned off) and for notification channels a user sets up themselves

## Run it

On any Linux machine with Docker (amd64 or arm64), one command downloads the published images, generates the
secrets and starts CertForge. Give it the URL people will use to reach it:

```bash
curl -fsSL https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/deploy/install.sh | sh -s -- https://certforge.example.com
```

Then open that URL and create the administrator (username and password). Everything lives in `./certforge`
(`docker-compose.yml` and `.env`); keep a copy of `.env`. To update later, run the same command again (it
keeps your `.env`) or `docker compose pull && docker compose up -d` in that folder.

Prefer to do it by hand, or to build from source? See [docs/deployment.md](docs/deployment.md). The web port
listens on 127.0.0.1 by default: put a reverse proxy or Tailscale Serve in front for other devices.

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

Code: AGPL-3.0-only ([LICENSE](LICENSE)). Original pack content: CC BY-SA 4.0; see
[docs/licensing.md](docs/licensing.md).
