# Licensing

> **Code: decided.** The project owner chose AGPL-3.0-only for the application code on 2026-12-18.
> Everything else below is still the *proposal* in [ADR-0006](adr/0006-licensing.md). This is not legal
> advice.

## Licences

| What | Licence | Where it is declared |
|---|---|---|
| Application code | AGPL-3.0-only | `LICENSE`, `package.json` |
| Original content in bundled packs (lessons, questions, flashcards, explanations) | CC BY-SA 4.0 | Each pack's `manifest.json` → `license.content` and its `LICENSE` file |
| Vendor exam facts (codes, domain names and weights, objective numbers and titles) | Vendor's own; used for identification only | Each pack's `attribution.json` |
| External resources (videos, articles, docs) | Their owners' | Linked only, never copied or re-hosted |
| Fonts (Geist, Geist Mono) | SIL OFL 1.1 | Via the `geist` npm package |
| Font (Fraunces) | SIL OFL 1.1 | Via `@fontsource-variable/fraunces` |

Contributions: a Developer Certificate of Origin sign-off (`git commit -s`) is proposed instead of a CLA.

## Open questions for the owner

1. **Content licence.** CC BY-SA 4.0 is proposed for original pack content. Note that the Network+
   lessons and questions are AI-drafted; how copyright applies to unedited AI output is unsettled, which
   is another reason to have people review and edit them.
2. **Vendor objective titles.** CertForge stores objective numbers and short titles so study progress can
   be tracked against them. CompTIA publishes its objectives as a free PDF with its own terms of use.
   Please review those terms and decide whether short titles with attribution are acceptable, or whether
   packs should paraphrase. The Network+ pack currently marks every title `unverified`.
3. **Trademarks.** "CompTIA" and "Network+" are trademarks of CompTIA. Packs carry a non-affiliation
   disclaimer, and the project name avoids vendor marks.

## Rules that apply whatever the outcome

- No exam dumps, leaked items, or text copied from commercial question banks or courses.
- Don't copy external material into a pack. Link to it, with `verifiedAt` recorded.
- Mark content `reviewed` only when a named person reviewed it.
