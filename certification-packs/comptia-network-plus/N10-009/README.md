# CompTIA Network+ (N10-009) pack

Status: **community content** (v0.8.0). Run `pnpm packs:validate` for the current coverage report.

- Exam outline: 5 domains, 25 objectives, learning paths.
- 88 links to Professor Messer's free N10-009 videos (linked, never copied; each checked on 2026-12-17).
  All of them play inside the app (YouTube's embed, from youtube-nocookie.com) so watch time is measured;
  embed ids read from each video page and checked as embeddable on 2026-12-19.
- Links to Dion Training's courses, practice exams and free study resources (paid items marked paid;
  checked on 2026-12-19).
- 25 lessons (one per objective), 150 practice questions (six per objective, all six question types) and
  250 flashcards (ten per objective), and a 204-term glossary.
- 11 drills: subnetting (three kinds, answers calculated with the working shown), binary/hex conversion and
  IPv6 (calculated), plus ports, IP protocol numbers, OSI layers, Wi-Fi bands and names, and put-in-order
  sequences (troubleshooting steps, DORA, TCP handshake, encapsulation). The fact and sequence drills were
  written with AI on 2026-12-18 and reviewed by the maintainer on 2026-12-19.

**How the content was made.** Lessons, questions, flashcards and the glossary were drafted by an AI model (Claude) in
December 2026 from general networking knowledge, in original wording, without copying any book, course,
CompTIA text or question bank. They are marked `origin: ai_generated`.

- *Lessons and questions:* a second, independent AI pass checked every answer key (no wrong keys; six smaller
  problems fixed). The project maintainer then reviewed all 25 lessons and 150 questions on 2026-12-18, so
  they are `reviewStatus: reviewed`.
- *Flashcards:* an independent AI pass fact-checked all 250 cards; it found two errors (rack-width and
  gigabit duplex wording), one card on the wrong objective and ten near-duplicates, all corrected. The
  project maintainer then reviewed all 250 cards on 2026-12-18, so they are `reviewStatus: reviewed`.

- *Glossary:* drafted by AI on 2026-12-18 and fact-checked by an independent AI pass (no factual errors;
  six misleading aliases and one imprecise definition corrected). The project maintainer then reviewed all
  204 terms on 2026-12-18, so they are `reviewStatus: reviewed`.

To review an item, check it against official documentation, edit it if needed, then set `reviewStatus` to
`reviewed` (and `origin` to `ai_assisted` if you changed it).

- Exam facts verified against CompTIA's Network+ page on 2026-12-17.
- All 25 objective titles and the domain weights were checked word for word against CompTIA's official N10-009 exam objectives (V9, document version 6.0) on 2026-12-18.
- CompTIA has published draft Network+ V10 objectives; an N10-010 pack will be a separate pack row and
  progress will not be merged across exam codes.
