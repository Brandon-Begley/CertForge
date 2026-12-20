# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versioning: [SemVer](https://semver.org/).

## Unreleased: notifications and automatic study tracking

- **Backups:** a `backup` service (PostgreSQL image, a few MB of memory) saves the database and the data volume
  daily (`CERTFORGE_BACKUP_TIME`, UTC) and keeps `CERTFORGE_BACKUP_KEEP` sets. **Admin → Backups** lists them,
  downloads them (audited) and has **Back up now**; it warns when a backup failed or is over two days old.
- **Your data:** Settings → Your data downloads everything stored about you as JSON (notification secrets left
  out), and lets you delete your own account with your password (never the last administrator).
- **Offline:** the app registers its service worker for everyone. Study pages you have opened (home, lessons,
  glossary, flashcards, plan, progress, certifications) open without a connection; other pages show an offline
  page. Flashcards save the next day's cards on the device, can be reviewed offline, and the ratings sync with
  their real times when you reconnect. Signing out deletes everything saved on the device.
- **Published images:** CI publishes multi-arch images (amd64, arm64) to `ghcr.io/brandon-begley/certforge-*`
  after every check passes (`edge` for main, version tags for releases), with `deploy/docker-compose.images.yml`
  to run them without building.
- **Catalog updates:** an administrator can turn on a daily catalog check (notifies admins of new
  certifications and updates) and automatic installation of updates for installed packs; **Update all** on the
  catalog page. Both off by default.
- **Five new packs (draft, AI-drafted and AI-checked, not yet reviewed by a person):** Cisco CCNA 200-301 v2.0,
  Microsoft AZ-900 and AZ-104, AWS CLF-C02 and SAA-C03, each with lessons, practice questions, flashcards, drills
  and linked free courses (in-app video for Jeremy's IT Lab, John Savill and freeCodeCamp). Check reports are in
  docs/content-checks.
- **Certifications by vendor:** the Certifications page shows a banner per vendor and one tile per certification
  holding its exams; onboarding, the certification switcher and the admin catalog group by vendor too. Badges are
  CertForge's own (no vendor logos); Microsoft-style codes show as "AZ" with "900".
- **Cisco command output drill** (`ios-output`): routing-table lookups, administrative distance, interface status
  and VLAN/trunk membership, generated with calculated answers.
- Catalog entries carry the certification name so exams of one certification are grouped.
- **Network diagram drills** (Network+ 0.9.0, A+ Core 1 0.5.0): a generated router, switch and PCs. Drag or
  tap a valid address onto each PC, or put each switch port in the right VLAN; wrong places are marked with
  the right answer and a reason per PC.
- **Exam-style drills:** "Read the output" (ipconfig, ping, tracert and nslookup output with one fault to
  find) and "Firewall rules" (which ACL rule handles a packet), generated fresh each time with the reasoning
  shown. Network+ 0.8.0, A+ Core 1 0.4.0, Security+ 0.4.0.
- **Drills count toward readiness** (model 1.1): each round adds evidence to its objectives' mastery.
- **Diagnostic test** (Practice → Mock exam → Diagnostic): one question per objective, then a list of the
  objectives you missed with links to them. It does not count as a mock exam score.
- **Certification badges:** every certification shows a CertForge-made badge (its short mark, such as N+, A+ 1
  or S+, on a colour per vendor) in setup, the certification switcher, Home, Study, the certification
  pages and the catalog. These are deliberately not vendor logos, which are trademarks CertForge has no
  licence to ship.
- **Videos play in the app and are measured.** Every Professor Messer video (249) now has a "Watch here"
  player on its objective page (YouTube's embed from youtube-nocookie.com, loaded only when you press play;
  driven over postMessage, so no YouTube script runs in CertForge's page). Only time the video is actually
  playing in a visible tab counts as study time, and it is marked watched once 80% of it has played. Links
  the app can't see stay as your own tick, labelled "marked by you".
- **Dion Training resources** added to all four packs: complete courses, practice exam and PBQ packs, labs,
  free study guides and readiness checks (packs: A+ and Security+ 0.3.0, Network+ 0.7.0).
- **Reviewed:** all A+ Core 1/Core 2 and Security+ content and every drill reviewed by the maintainer (A+ and
  Security+ packs 0.2.0, Network+ 0.6.1).
- **New certifications:** CompTIA A+ Core 1 (220-1201), A+ Core 2 (220-1202) and Security+ (SY0-801, the
  exam CompTIA launched on 2026-11-17). Each has a lesson, six questions and ten flashcards per objective,
  drills, and links to Professor Messer's free videos. Objective titles verified against CompTIA's official
  PDFs; all content AI-drafted and AI fact-checked.
- **Drills** (sidebar, or the Drills tab in Practice): endless subnetting, binary/hex and IPv6 practice with
  calculated answers and the working shown, plus fact drills (ports, OSI layers, Wi-Fi, Windows and Linux
  commands, RAID, crypto) and put-in-order drills (troubleshooting, malware removal, incident response,
  order of volatility). Results are saved per round, and drill time counts toward automatic study tracking.
- **Network+ pack 0.6.0:** 11 drills; its LICENSE no longer says the licence is pending.
- Catalog notes now count fact drills among the items that need review.
- **Network+ pack 0.5.1:** the maintainer reviewed the glossary; all 629 items are now reviewed by a person.
- **Licensing decided:** original pack content is CC BY-SA 4.0 (code stays AGPL-3.0-only); vendor objective
  titles are quoted exactly with attribution; contributors sign off commits (DCO), no CLA.
- **Study plan** (sidebar, or "Week-by-week plan" on Home): every week up to your exam date, with objectives
  to learn (shared out by your study days), weak objectives to review, and mock exams mid-way and in the final
  week. It says whether your study time covers the work left. No exam date: the next four weeks at your pace.
- **Glossary** (sidebar): 204 terms and acronyms with definitions, filterable, linked to objectives; terms
  appear in search and as "Key terms" on each objective page.
- **Network+ pack 0.5.0:** the glossary, AI-drafted and AI fact-checked (six misleading aliases and one
  definition corrected), not yet reviewed by a person and labelled so.
- The sidebar fits on short windows.
- **Readiness over time** on Progress: the estimate and practice mastery for each of the last 60 days, worked
  out again from the evidence you had on each day.
- **Practice by domain** (the "Questions from" list, or tap a domain on Progress) and a **practice history**
  page listing every answer, with a filter for wrong ones.
- **Network+ pack 0.4.1:** the maintainer reviewed the 250 flashcards; all 425 items are now reviewed.
- **Flashcards** (sidebar → Flashcards, or Practice → Flashcards). Recall, reveal, then rate Again / Hard /
  Good / Easy; FSRS spaced repetition decides when each card comes back, and each button shows that
  interval. Keyboard: Space shows the answer, 1–4 rate it. Up to 20 new cards a day (Settings → Study
  preferences), due cards first, then new ones from objectives you've started. Write your own private
  cards, optionally tied to an objective. Reviews of cards seen a day or more earlier feed the retention
  part of the readiness estimate (20%) once there are 20 of them. Home's study plan shows cards due.
- **Network+ pack 0.4.0:** 250 flashcards (ten per objective), drafted by AI and fact-checked by a second AI
  pass; not yet reviewed by a person, and labelled so. The 25 lessons and 150 questions are now marked
  reviewed (the maintainer reviewed them on 2026-12-18) and count at full weight.
- **Timed mock exams** (Practice → Mock exam). Short (30 questions) or full length (as long as the real
  exam), spread across domains by exam weight, questions you haven't seen first. The clock runs on the server:
  leave and come back to resume; at zero your answers are handed in. Results show by-domain scores and every
  explanation, including for questions left blank. An exam on time with at least half new questions counts
  for 30% of the readiness estimate; Progress lists your recent mock exams and whether each counted.
- Pack archives are now byte-identical in every timezone (CI's catalog check failed on a US-built zip).
- **Notifications.** A bell and inbox; daily study reminder, Sunday weekly summary and exam countdown at the
  time you choose (Settings → Notifications). Deliver them to this browser (push, also as an installed app),
  email, ntfy, Discord, Slack, Telegram, Gotify or a signed webhook, with a "Send test" button. Channel
  settings are encrypted and never shown again. Webhooks can't reach private networks unless an admin allows
  the host (Admin → Notifications, which also holds SMTP settings and delivery stats).
- **Study tracking works on its own.** Active minutes on lessons and practice are counted automatically
  (only while the tab is visible and you've interacted in the last five minutes), and ticking a video adds
  its length. A pill on those pages shows today's total. Turn it off in Settings → Study preferences. Manual
  logging stays for study done elsewhere.
- **Network+ pack 0.3.2:** all 25 objective titles verified against CompTIA's official objectives.
- Installable as an app (web manifest and icons).

## Unreleased: new design across the whole app

- **New look everywhere** ("night study"): near-black surfaces, royal blue and violet, Roboto, Lucide icons, fully rounded buttons, segmented gauges and a study heatmap. Sign-in, setup, registration, onboarding, every learner page and the admin console use it. Design notes: `docs/design-system.md`.
- **Home** (`/dashboard`): a layered "continue studying" card, today's 3-step plan (lesson, video, practice), domain cards, recommended links, recent activity, and a side column with readiness, exam countdown, activity heatmap, weakest domains and your schedule.
- **Study** (`/learn`): Overview, Curriculum, Practice, Resources and Progress tabs. The curriculum shows a status per objective, including "needs review" below 60% practice mastery.
- **Practice**: new practice sets (5, 10 or 20 questions) answered full screen with a navigator, flags and a clock, then graded together with a results page. The one-question-at-a-time mode stays as "Quick practice".
- **Progress** (`/progress`, new): readiness and course completion as separate gauges, how readiness is worked out, domain mastery, daily accuracy, weekly study time, a 6-month heatmap and weakest objectives.
- **Search** (`/search`, new) across objectives, lessons and resources.
- **Navigation**: desktop sidebar that collapses to icons; a blue bottom bar on phones with a Profile sheet (Settings, Certifications, Resources, Admin, Sign out).
- The theme setting is gone: the design is dark only for now.
- Removed the Fraunces font and the notebook styles.

## [Unreleased] – 0.1.0

### Added
- Onboarding: prior certifications are picked from a list (with "None yet"); typing is only for unlisted ones.

### Changed (practice)
- Ordering questions: drag items into place (mouse, touch, or keyboard with screen-reader announcements);
  the up/down buttons remain. Uses dnd-kit (MIT).

### Added (pack catalog)
- **Add a certification** (Administration): lists packs from a catalog with what each contains and how
  much is reviewed, and installs or updates one with a click. Downloads are checksum-verified and then
  validated like uploads; tampered archives are refused and audited.
- `pnpm packs:catalog` builds a catalog (deterministic archives plus `catalog/index.json`); the repository
  ships one for the bundled packs. `CERTFORGE_CATALOG_URL` selects another catalog or turns it off.
- Licence decided: AGPL-3.0-only for code.

### Added (lessons and practice)
- Lesson reader: sanitised Markdown lessons per objective, "Mark as read", and an "updated since you read
  it" note when a lesson's revision changes.
- Practice: all six question types (single and multiple choice, true/false, matching, ordering,
  fill-in-the-blank), graded on the server; answers and explanations are only sent after you answer.
  Missed questions come back first. New Practice section in the navigation.
- Practice answers now feed the readiness estimate (unreviewed questions at reduced weight).
- Pack format: new `origin` value `ai_generated` (AI-drafted, not yet edited by a person), also on lessons.
- Network+ pack 0.3.1: 25 lessons and 150 questions, drafted by AI and labelled as such; not yet reviewed
  by a person.

### Fixed
- Local development, test and E2E databases are now created as UTF-8 (on Windows they defaulted to
  WIN1252 and rejected lesson text). Docker deployments were unaffected.

### Added (study material)
- Study material per objective: packs' `resources.json` is now installed (new tables `pack_resource`,
  `resource_objective`, `resource_progress`) and shown on each objective with a "watched" checkbox;
  course-wide material appears at the top of Study. Watching something starts the objective, never
  completes it.
- Network+ pack 0.2.0: 88 links to Professor Messer's free N10-009 videos, mapped to all 25 objectives.
  Every link was opened on 2026-12-17 and its page title matched the video name.

### Changed
- Visual identity "study notebook": warm paper, ink text, forest-green accent, highlighter yellow for the
  active section and selections, Fraunces serif headings, ruled-paper backgrounds, new tick-and-highlighter
  logo. Re-validated colour contrast and chart palette. (Replaces a navy/terminal look that was too close
  to the owner's personal site.)
- Navigation renamed and explained: Today, Study, Certifications, Settings, Admin, each with a one-line
  description; every page states its purpose; a dismissible "How CertForge works" guide on Today.
- Onboarding is a five-step wizard (certification, experience, certifications held, schedule, plan
  summary) with a progress bar, Back/Next and an editable summary.
- Dashboard opens with a greeting and a "Start/Continue" button for the next objective.
- First-run setup asks only for a username, password and confirmation (email optional) instead of a
  token from the server log. The token is now opt-in via `CERTFORGE_SETUP_TOKEN`. New instances start with
  invite-only registration; the site name stays "CertForge" for now.
- Phase 0 foundations: architecture, ADRs 0001–0012, database schema, certification pack format v1 with
  validator and installer, readiness model v1, design system, notification provider design.
- Phase 1: setup wizard, sign-in with per-IP and per-account throttling, registration
  policy and invites, onboarding, dashboard, objective tracking and study logging, certifications,
  settings, administration (users, registration, packs, audit log), offline account recovery script,
  background worker.
- CompTIA Network+ N10-009 pack: exam facts and domain weights verified, objective titles **unverified**,
  no study content yet.
- Docker images, Compose file and CI workflow (written; not yet run).

### Fixed
- Forms no longer clear the user's answers when the server returns a validation error (onboarding, setup,
  registration, settings, admin create-user).
