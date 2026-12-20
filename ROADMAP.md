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

## Phase 2: Study content and practice ✅ (review workflow still open)

- ✅ Curated resource links per objective, with watched tracking (Network+: 88 free videos)
- ✅ Lesson reader (sanitised Markdown) with "read" tracking; glossary (204 terms, in search and on each objective)
- ✅ Question engine for all six question types, with explanations; answers never sent before submitting
- ✅ Practice by objective or domain (missed questions first); attempts feed the readiness estimate; practice history page
- ☐ Content review workflow (draft → in review → reviewed, with a named reviewer)
- ✅ Network+ content: 25 lessons, 150 questions, 250 flashcards, 204 glossary terms; AI-drafted, AI-checked,
  reviewed by the maintainer (2026-12-18)
- ◐ A+ Core 1 (220-1201), A+ Core 2 (220-1202) and Security+ (SY0-801) packs (2026-12-19): 90 lessons, 540
  questions, 900 flashcards, objective titles verified against the official PDFs, every answer key and fact
  checked by an independent AI pass, then reviewed by the maintainer (2026-12-19).
- ◐ Cisco CCNA (200-301 v2.0), Microsoft AZ-900 and AZ-104, AWS CLF-C02 and SAA-C03 packs (2026-12-19): 88
  lessons, 528 questions, 880 flashcards, 42 drills, 253 linked resources (143 videos play in the app: Jeremy's IT
  Lab, John Savill, freeCodeCamp). Outlines copied from the official vendor documents; every answer key and fact
  checked by an independent AI pass with web verification (docs/content-checks). **Not yet reviewed by a person.**
- ✅ Certifications shelved by vendor (2026-12-19): a banner per vendor, one tile per certification with its exams
  (A+ Core 1 and Core 2 together), entry-level first; vendor groups in onboarding, the switcher and the catalog

- ✅ Pack catalog: "Add a certification" with one-click, checksum-verified installs (`pnpm packs:catalog`)

## Phase 3: Assessment and readiness ✅

- ✅ Timed mock exams (domain-weighted selection, unseen-first, auto hand-in, resumable, feed readiness). A diagnostic (one question per objective, lists weak objectives; not counted as a mock score) ✅ (2026-12-19).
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
- ✅ PWA: installable, push, offline study pages and offline flashcard review that syncs (2026-12-19)

## Phase 5: Labs and interactive practice ✅ (device placement still open)

- ✅ Drills (built-in lab types; packs only supply data): subnetting, binary/hex conversion and IPv6, with
  generated problems and calculated answers that show the working; fact recall (ports, OSI, commands,
  RAID, crypto…) and put-in-order (troubleshooting, malware removal, incident response). 28 drills across
  the four packs; rounds are saved.
- ✅ Exam-style drills (2026-12-19): read the output (generated ipconfig, ping, tracert, nslookup with one
  fault to diagnose) and firewall rules (first-match ACLs); answers calculated and tested against independent
  parsing of the exhibit
- ✅ Drill rounds feed readiness (model 1.1: mastery evidence for the drill's objectives, never the gates)
- ✅ Network diagram drills (2026-12-19): drag or tap valid IP addresses onto PCs (with network, broadcast,
  gateway and out-of-range traps) or set switch-port VLANs to match addressing; generated, answers checked
  against the drawn diagram
- ✅ Cisco command output drills (2026-12-19): generated show ip route (longest-prefix match), administrative
  distance, show ip interface brief (Layer 1 vs Layer 2 faults) and show vlan brief / show interfaces trunk
- ☐ Device-placement diagrams (which device goes where) as pack-authored drills

## Phase 6: Identity and operations ☐

- ✖ OIDC sign-in and 2FA: dropped by the owner (2026-12-18); username and password only
- ✅ Data export (per-user JSON), self-service account deletion, daily backups with an admin page (2026-12-19)
- ✅ Published multi-arch images on ghcr.io, tested by CI before publishing (2026-12-19)

## Phase 7: Community packs ☐

- ✅ More certifications: A+ Core 1, A+ Core 2, Security+ (2026-12-19)
- ✅ Remote catalog: new certifications and updates without updating the app; optional daily check and
  automatic updates (2026-12-19)
- ☐ Pack authoring guide and template repository; signed packs
