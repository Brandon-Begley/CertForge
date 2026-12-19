# Certification pack specification (format v1)

A certification pack is a folder (or a `.zip` of that folder) of **declarative data**: JSON, Markdown and
images. Packs never contain code. CertForge validates every pack before it touches the database, and the
same rules apply to bundled packs, uploaded packs and packs in CI.

- Source of truth: the Zod schemas in `packages/schemas/src/pack.ts`
- Generated JSON Schema (for editors and other tools): `docs/schemas/*.schema.json` (`pnpm packs:schemas`)
- Validator: `pnpm packs:validate [dir…]`. Hash helper: `pnpm packs:hash <dir>`
- Decision record: [ADR-0005](adr/0005-declarative-packs.md)

> **Status:** the installer imports objectives, learning paths, lessons, questions, flashcards, resources,
> glossary terms and drills, and the app uses all of them. `assessments.json` is validated but not used yet;
> mock exams are built from the question pool (see ROADMAP.md).

## Layout

```
<vendor-cert>/<EXAM-CODE>/
  manifest.json        required – identity, exam facts, version, licence, file hashes
  objectives.json      required – domains (weights sum to 100), objectives, learning paths
  attribution.json     required – where every non-original fact came from, and under what licence
  LICENSE              required – licence text for the pack's original content
  README.md            optional – for humans browsing the repository
  questions.json  flashcards.json  resources.json  glossary.json
  lessons.json  assessments.json  labs.json                     optional
  lessons/*.md         lesson bodies referenced from lessons.json
  assets/*             images: .png .jpg .jpeg .webp .gif
  labs/*               lab data files
```

Files must sit at the pack root or in `lessons/`, `labs/` or `assets/`.

Allowed file types: `.json .md .txt .png .jpg .jpeg .webp .gif`, plus `LICENSE`, `NOTICE` and `README`
without an extension. **SVG and HTML are rejected** because they can carry scripts. Hidden files, symlinks,
absolute paths, `..`, backslashes and case-insensitive duplicate names are rejected too. Default limits:
archive 25 MiB, unpacked total 100 MiB, one file 10 MiB, 2,000 files. Archives are inflated in memory with
byte counting, so a zip bomb cannot exhaust the disk.

## Identity and versioning

| Field | Meaning |
|---|---|
| `id` | Pack slug, e.g. `comptia-network-plus`. Lowercase words joined by single dashes. |
| `exam.code` | Exam revision, e.g. `N10-009`. **(id, exam.code) is one certification.** A new exam code is a separate certification with separate progress; CertForge never merges progress across exam revisions. |
| `version` | SemVer of the pack content. Any content change must increase it. |
| `minAppVersion` | Oldest CertForge that understands the pack. Newer requirements are refused with a clear message. |
| `files` | SHA-256 of every file except `manifest.json`. Missing, extra or modified files fail validation. |

Install outcomes, from `planInstall`:

- **install**: a new (id, exam.code).
- **update**: a higher version. Content rows are matched by **stable ID**. Titles and text update in place,
  so learner progress on an unchanged ID is kept. IDs that disappear are **retired** (`retiredAt` set),
  never deleted, so history survives.
- **unchanged**: same version and same checksum, so nothing happens.
- **refused**: a lower version (downgrade), or the same version with different content.

## Stable IDs

IDs may contain letters, digits, `.`, `-` and `_`, and must start with a letter or digit. Treat an ID as
permanent. If the meaning of an item changes substantially, give it a new ID and let the old one retire;
don't reuse the old ID for something else. Items with a `revision` number (questions, flashcards, lessons)
should bump it when their text changes, so later phases can tell learners that an item changed since they
last answered it.

## Verification and honesty fields

- `exam.verification` and every objective's `verification` hold `status: verified | unverified`, plus the
  `source` and `checkedAt` date when verified. Use `verified` only after checking the vendor's own current
  document. Unverified objectives are shown with a warning in the UI, and the validator reports them.
- `reviewStatus` (`draft | in_review | reviewed | retired`) on questions, flashcards, lessons and labs.
  **Only mark `reviewed` when a named person actually reviewed it.** The readiness model gives unreviewed
  items half weight.
- `origin` on questions and lessons: `original` (written by a person), `ai_assisted` (drafted with AI help,
  then edited by a person), `ai_generated` (drafted by AI, not yet edited by a person; the UI says so) or
  `licensed`. Exam dumps, leaked items and copies of commercial question banks are never acceptable,
  whatever their claimed origin.
- `resources[].verifiedAt` is required: the date someone opened the link and confirmed that it matches the
  title and description. Embeds are allowed only where the provider permits them (`youtube` today).

## Drills (labs.json)

Packs never ship code. A drill names a built-in **lab type** and gives it parameters, which are validated
against that type when the pack is checked (`@certforge/drills`):

| `labType` | Params | Notes |
|---|---|---|
| `subnetting` | `minPrefix`, `maxPrefix` (8–30), `tasks` (subset of network, broadcast, first-host, last-host, usable-hosts, mask, prefix-from-mask, same-subnet, subnets-for-hosts, subnet-count) | Generated problems; answers calculated |
| `number-conversion` | `kinds` (dec-to-bin, bin-to-dec, dec-to-hex, hex-to-dec, bin-to-hex) | Generated |
| `ipv6` | `tasks` (compress, expand, type) | Generated; RFC 5952 short form |
| `cli-output` | `scenarios` (apipa, gateway-off-subnet, no-dns, upstream, gateway-down, tracert, nslookup-timeout, nxdomain) | Generated Windows ipconfig/ping/tracert/nslookup output with one fault to diagnose |
| `firewall-rules` | none | Generated first-match rule set (firewall or ACL); which rule handles each packet |
| `network-diagram` | `tasks` (addresses, vlans) | Generated router/switch/PC diagram; place addresses or VLANs on it (drag or tap) |
| `ios-output` | `tasks` (route-lookup, admin-distance, interface-status, vlan-port) | Generated Cisco IOS show output: longest-prefix match, administrative distance, interface status, VLAN/trunk membership |
| `recall` | `question` with `{prompt}`, optional `reverseQuestion` with `{answer}`, `items: [{prompt, answer, note?}]` (≥ 4 different answers) | Multiple choice; distractors are other items' answers, never a second correct one |
| `sequence` | `sequences: [{question, steps (3–12, in order), note?}]` | Put in order |

Generated drills hold no facts, so there is nothing to review; `recall` and `sequence` drills carry a
`reviewStatus` like any other content.

## Markdown rules

Markdown fields and lesson files may not contain raw HTML that could run code (`<script>`, `<iframe>`, event
handlers, `style` and so on), or `javascript:`, `vbscript:` or `data:` links. The validator rejects them,
and rendering sanitises again as defence in depth.

## Referential integrity (checked)

Every `objectiveIds` entry must exist in `objectives.json`. Learning paths must reference real objectives.
Answer keys must point to real choices, prompts and targets, `ordering` answers must be a permutation of the
items, multiple-choice answers need at least two correct choices, `lessons[].file` and `media.path` must
exist in the pack, and fixed assessments must reference existing questions.

## Licensing of pack content

Original pack content carries the licence named in `license.content` (CertForge's bundled packs propose
CC-BY-SA-4.0; see [docs/licensing.md](licensing.md)). Vendor exam objective titles are listed for
identification and remain the vendor's material, so record their source in `attribution.json`.

## Creating a pack

1. Copy `tests/fixtures/packs/example-cert/EX-100` as a starting point.
2. Edit the JSON (the editor will validate against `docs/schemas` if you keep the `$schema` lines).
3. Run `pnpm packs:hash <dir>` to write the file hashes, then `pnpm packs:validate <dir>`.
4. In CertForge: **Administration → Certification packs → Upload** (a `.zip` of the folder), or place the
   folder under `CERTFORGE_PACKS_DIR` and use **Sync bundled packs**.
5. To publish it in a catalog, run `pnpm packs:catalog`. It validates every pack, writes a deterministic
   archive per version to `catalog/packs/` and lists the latest of each in `catalog/index.json`
   (with a SHA-256 per archive and an honest one-line note on how much content is reviewed). A changed
   pack needs a new version number; the script refuses to overwrite a published archive.
