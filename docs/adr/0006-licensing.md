# ADR-0006: Licensing — AGPL-3.0 code, separately licensed content

Status: **Accepted (owner, 2026-12-18):** AGPL-3.0-only for code; CC BY-SA 4.0 for original pack content;
vendor objective titles quoted exactly, with attribution, for identification only; DCO sign-off for
contributions (no CLA).

## Context
CertForge is a network service. Certification content has different needs from code (attribution, reuse by
other study tools), and third-party material (vendor exam objectives, external resources) has its own terms.

## Proposal
- Application code: **AGPL-3.0-only** (LICENSE). Network use counts as distribution, so hosted forks must
  share changes.
- Original first-party pack content (lessons, questions, flashcards, glossary): **CC BY-SA 4.0** (accepted), declared per pack in
  `manifest.json` and the pack's `LICENSE` file.
- Vendor material: only facts needed to organize study (exam code, domain names and weights, objective
  numbers and titles) with attribution; no copying of the vendor's detailed objective sub-bullets, prose or
  practice items. Accepted by the owner; titles are quoted exactly and attributed in `attribution.json`.
- External resources are linked with attribution, never redistributed.

## Alternatives
| Option | Effect |
|---|---|
| GPL-3.0 | Copyleft, but hosted SaaS forks need not share changes. |
| MPL-2.0 | File-level copyleft; easier embedding in proprietary products. |
| Apache-2.0 / MIT | Permissive; anyone may build closed hosted offerings. Maximizes adoption. |
| Content CC BY 4.0 | Permissive content reuse, incl. in closed products. |
| Content CC BY-NC-SA 4.0 | Blocks commercial reuse but is not OSI/"open" and complicates contributions. |

Contributions use a Developer Certificate of Origin sign-off (`git commit -s`) instead of a CLA (accepted).
