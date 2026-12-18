# Licensing

> **Decided by the project owner on 2026-12-18** ([ADR-0006](adr/0006-licensing.md)): AGPL-3.0-only for
> the application code, CC BY-SA 4.0 for original pack content, vendor objective titles quoted with
> attribution, and DCO sign-off for contributions. This is not legal advice.

## Licences

| What | Licence | Where it is declared |
|---|---|---|
| Application code | AGPL-3.0-only | `LICENSE`, `package.json` |
| Original content in bundled packs (lessons, questions, flashcards, glossary, explanations) | CC BY-SA 4.0 | Each pack's `manifest.json` → `license.content` and its `LICENSE` file |
| Vendor exam facts (codes, domain names and weights, objective numbers and titles) | Vendor's own; used for identification only | Each pack's `attribution.json` |
| External resources (videos, articles, docs) | Their owners' | Linked only, never copied or re-hosted |
| Fonts (Geist, Geist Mono) | SIL OFL 1.1 | Via the `geist` npm package |
| Font (Roboto) | SIL OFL 1.1 | Via `@fontsource-variable/roboto` |

Contributions: a Developer Certificate of Origin sign-off (`git commit -s`), no CLA.

## Decisions on vendor material

1. **Objective titles.** Packs quote the vendor's objective numbers and short titles exactly, with
   attribution, so progress can be tracked against them. Detailed sub-objective lists, prose and practice
   items are never copied. (Owner decision, 2026-12-18.) The Network+ titles were checked word for word
   against the official objectives document.
2. **Trademarks.** "CompTIA" and "Network+" are trademarks of CompTIA. Packs carry a non-affiliation
   disclaimer, and the project name avoids vendor marks.

Note on AI-drafted content: the Network+ lessons, questions, flashcards and glossary were drafted with AI
and reviewed by a person. How copyright applies to AI-assisted text is unsettled; the CC BY-SA 4.0 licence
covers whatever rights the project holds in it.

## Rules that apply whatever the outcome

- No exam dumps, leaked items, or text copied from commercial question banks or courses.
- Don't copy external material into a pack. Link to it, with `verifiedAt` recorded.
- Mark content `reviewed` only when a named person reviewed it.
