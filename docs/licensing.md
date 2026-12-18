# Licensing

> **Decided by the project owner on 2026-12-18:** AGPL-3.0-only for the application code and CC BY-SA 4.0
> for original pack content ([ADR-0006](adr/0006-licensing.md)). The open questions below remain. This is
> not legal advice.

## Licences

| What | Licence | Where it is declared |
|---|---|---|
| Application code | AGPL-3.0-only | `LICENSE`, `package.json` |
| Original content in bundled packs (lessons, questions, flashcards, glossary, explanations) | CC BY-SA 4.0 | Each pack's `manifest.json` → `license.content` and its `LICENSE` file |
| Vendor exam facts (codes, domain names and weights, objective numbers and titles) | Vendor's own; used for identification only | Each pack's `attribution.json` |
| External resources (videos, articles, docs) | Their owners' | Linked only, never copied or re-hosted |
| Fonts (Geist, Geist Mono) | SIL OFL 1.1 | Via the `geist` npm package |
| Font (Roboto) | SIL OFL 1.1 | Via `@fontsource-variable/roboto` |

Contributions: a Developer Certificate of Origin sign-off (`git commit -s`) is proposed instead of a CLA.

## Open questions for the owner

1. **Vendor objective titles.** CertForge stores objective numbers and short titles so study progress can
   be tracked against them. CompTIA publishes its objectives as a free PDF with its own terms of use.
   Please review those terms and decide whether short titles with attribution are acceptable, or whether
   packs should paraphrase. The Network+ titles have been checked word for word against the official
   objectives document, so they are exact quotations of short titles.
2. **Trademarks.** "CompTIA" and "Network+" are trademarks of CompTIA. Packs carry a non-affiliation
   disclaimer, and the project name avoids vendor marks.

Note on AI-drafted content: the Network+ lessons, questions, flashcards and glossary were drafted with AI
and reviewed by a person. How copyright applies to AI-assisted text is unsettled; the CC BY-SA 4.0 licence
covers whatever rights the project holds in it.

## Rules that apply whatever the outcome

- No exam dumps, leaked items, or text copied from commercial question banks or courses.
- Don't copy external material into a pack. Link to it, with `verifiedAt` recorded.
- Mark content `reviewed` only when a named person reviewed it.
