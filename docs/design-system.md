# Design system

CertForge is a study tool people open every day. Its identity (chosen by the project owner, 2026-12-17) is a
**study notebook**: warm paper, ink-dark text, a forest-green pen for actions and a highlighter for "you are
here". It is deliberately different from the owner's personal site (dark navy, terminal style).

**Principles**

- Show real data or an honest empty state; never filler numbers.
- One action colour (forest green). Highlighter yellow marks the current section, selections and key words,
  never information on its own.
- Friendly sentences for people ("Good evening, avery. 88 days until your exam.").
- Every control works with a keyboard and a screen reader.

Tokens live in `apps/web/src/app/globals.css`. Components live in `apps/web/src/components/ui`.

## Identity

- **Logo:** a pen tick over a highlighter stroke on a forest-green tile (`components/brand.tsx`, also
  `app/icon.svg`); wordmark "CertForge" in Fraunces with "Forge" highlighted.
- **Type:** Fraunces (variable serif, SIL OFL, self-hosted via `@fontsource-variable/fraunces`) for page
  titles, panel titles and big numbers; Geist for everything else.
- **Paper:** `.ruled` draws faint notebook rules and a red margin line (auth, onboarding, the Today greeting).
  `.highlighter` puts a marker stroke behind inline text.
- **Navigation:** every section has a one-line hint under its name; the active one is highlighted.

## Not used

Glassmorphism, decorative illustrations, emoji in UI text, motion that doesn't explain a state change, and
any button or chart without a working action or real data behind it. Ruled paper is the only background
pattern.

## Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f8f5ee` | `#161410` | Page background (paper) |
| `--surface` / `-2` / `-3` | `#fffdf8` / `#f2ede2` / `#e9e2d3` | `#1e1b16` / `#27231d` / `#312c24` | Cards, sidebar/hover, pressed |
| `--border` / `-strong` | `#e4dccb` / `#8f8574` | `#36302a` / `#7b7161` | Dividers / input outlines (3:1) |
| `--text` / `-2` / `-3` | `#1f1b16` / `#4a433a` / `#655c50` | `#f0eadd` / `#cbc2b2` / `#a69d8d` | Ink: primary, secondary, tertiary |
| `--accent` | `#24613a` | `#8fd3a0` | Actions, links, progress, focus |
| `--highlight` | `#fbe38a` | `#3d3511` | Active nav, selected chips, `<mark>` (text stays ink) |
| `--rule` / `--margin` | `#e6dfcf` / `#e9b3a8` | `#26221c` / `#4a2e2a` | Decorative notebook lines only |
| `--success` `--warning` `--danger` | `#1c7a3c` `#8a5a00` `#b42a2a` | `#6fcf8c` `#e7b54e` `#f07a72` | Status only, always with a text label |

Every text colour was checked by script against every background it sits on, including the highlighter:
4.5:1 for text, 3:1 for input outlines (WCAG 2.2 AA). Dark mode ("night notebook") has its own values.

**Chart palette** (`--chart-1…5`): green, blue, amber, purple, red, in that fixed order. Light
`#2e7d4f #3b5bcc #b26a00 #8a3fb5 #c0394b`, dark `#47a366 #7c94f0 #c48a1c #a874cc #dc5a66`. Both pass the
palette validator (lightness band, chroma floor, colour-vision-deficiency separation, contrast on the
surface). Charts use a single series where possible, have tooltips, and offer a "View as table" alternative.

## Type and spacing

- Fonts: Fraunces, Geist and Geist Mono, all self-hosted with no external font requests. Numbers use tabular figures.
- Base size 14px: page title Fraunces 30/600 (greeting up to 36), panel title Fraunces 16/600, body 14/400, secondary text 13 and 12.
- Spacing: a 4px grid. Panels pad 20px; grid gaps 24px; page gutters are 32px on desktop and 16px on mobile.
- Radius: 8px on controls, 12px on panels and cards. Badges are small mono rectangles (4px radius).

## Layout

- **Desktop:** a collapsible left sidebar (state kept in a cookie, so there's no layout shift on load)
  holding Dashboard, Learn, Certifications and Settings, with Administration shown to admins only. Account
  and theme sit at the foot.
- **Mobile (below 1024px):** a fixed bottom bar with four destinations and "More", which opens a sheet. No
  page may scroll horizontally; the E2E suite checks this on every main page.
- Pages start with a `PageHeader` (title, one-line context, at most one primary action). Content sits in
  `Panel`s on a grid that collapses to one column.

## Components (`components/ui`)

`Button` (primary, secondary, ghost, danger; sm and md), `Input`, `Textarea`, `Select`, `Checkbox`, `Field`
(label, hint and error wiring), `Panel`/`PanelHeader`/`PanelBody`, `PageHeader`, `EmptyState` (says what
to do next), `Stat`, `Badge`, `Notice` (info, success, warning, danger with `role=status` or `alert`),
`Progress` (labelled, with a numeric value), `Table`, `Dialog` (Radix: focus trap, Esc, labelled) and
`SubmitButton` (pending state).

## Accessibility checklist

- Visible focus ring (`--focus`, 2px) on every interactive element, and a "Skip to content" link.
- Every form input has a `<label>`. `Field` ties hint and error text to the control with `aria-describedby`
  and sets `aria-invalid`; errors are announced (`role=alert`).
- State is never conveyed by colour alone (badges carry text; progress shows numbers).
- Touch layouts: inputs and selects are 40px tall below the `md` breakpoint (32px on desktop) and the bottom
  navigation items are 56px. `prefers-reduced-motion` is respected.
- Theme: light, dark or system, applied before first paint (no flash) and saved per device (local storage).
