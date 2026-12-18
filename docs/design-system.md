# Design system

CertForge is a study tool people open every day, often for long sessions. Its look (chosen by the project
owner, 2026-12-18, after a prototype review) is **night study**: near-black surfaces, royal blue for
actions and navigation, violet as a complementary accent. The visual reference was the eMentor online-course
UI kit (ThemeForest); CertForge takes inspiration from it but uses none of its files, screens or artwork.

**Principles**

- Show real data or an honest empty state; never filler numbers. Course completion and exam readiness
  are always labelled separately.
- One obvious next step on Home. Detailed numbers live on Progress, not Home.
- Saturated colour only for primary actions, navigation, selected states and meaningful content. Most
  of the interface stays near-black or charcoal.
- Every control works with a keyboard and a screen reader.

Tokens live in `apps/web/src/app/globals.css`. Basic components live in `apps/web/src/components/ui`;
the larger pieces (gauges, heatmap, artwork, charts) live in `apps/web/src/components/cfx`.

## Identity

- **Logo:** a white check on a rounded blue-to-violet badge (`components/brand.tsx`, also `app/icon.svg`).
  It is drawn with a CSS gradient so several copies on one page (some hidden) all render.
- **Type:** Roboto (variable, SIL OFL, self-hosted via `@fontsource-variable/roboto`) for everything;
  Geist Mono for codes and paths. No external font requests. Numbers use tabular figures.
- **Artwork:** original SVG drawings in `components/cfx/art.tsx` (a small network topology, a badge, a
  compass, per-domain thumbnails). No stock photography.
- **Signature pieces:** the layered featured card (`.cfx-stack` + `.cfx-feature`), segmented semicircle
  gauges (`SegmentedGauge`), the study-activity heatmap (`ActivityHeatmap`) and the solid blue bottom bar on
  phones.

## Not used

Glassmorphism, neon borders, glow effects, gradients on ordinary cards, emoji in UI text, rows of
identical stat cards on Home, and any button or chart without a working action or real data behind it.

## Colour tokens

Dark only for now (`ThemeProvider` forces it). A light variant can be added later with its own values.

| Token | Value | Use |
|---|---|---|
| `--bg` / `--bg-2` | `#0d0d10` / `#121216` | Page / sidebar |
| `--surface` / `-2` / `-3` | `#19191f` / `#202129` / `#2b2c35` | Cards / inputs, hover / pressed, tracks |
| `--border` / `-strong` | `#2b2c35` / `#6a6b78` | Card dividers / input and button outlines (3:1) |
| `--text` / `-2` / `-3` | `#f5f5f7` / `#a4a5b0` / `#8d8e9a` | Primary, secondary, tertiary text |
| `--brand` / `-bright` / `-deep` | `#2166f5` / `#3478ff` / `#103b97` | Fills: primary buttons, active nav, featured gradient |
| `--brand-bar` | `#1d5bdb` | Phone bottom bar (white 5.9:1, inactive `#e3eafd` 4.9:1) |
| `--accent` | `#7ba4ff` | Text-safe blue for links and focus (7:1 on cards) |
| `--violet` / `--violet-text` | `#713ae8` / `#b195ff` | Accent fills (avatar) / accent text |
| `--success` `--warning` `--danger` | `#32c985` `#f5b942` `#ef5350` | Status only, always with a text label or icon |

Measured contrast (WCAG 2.2 AA): text-2 7.2:1 and text-3 5.4:1 on cards; white on `--brand` 4.9:1; status
colours 5:1 or more on cards and on their soft backgrounds; input outlines 3.3:1 against the card. Text on
the blue featured card is full white. Gauge segments are decorative; the number is always printed.

**Charts:** blue (`#3478ff`) and violet (`#713ae8`) lead; green, amber and red are reserved for
performance states. Dark chart backgrounds, faint gridlines (`#2b2c35`), readable 12px labels and a hover
tooltip on every chart. Single-series charts have no legend.

## Type and spacing

- Desktop: page title 28–30px/600, section heading 20px/600, card title 16–18px, body 15–16px, supporting
  text 13–14px. Phone: page title 22–26px, section heading 18px.
- Spacing on an 8px rhythm. Card radius 16px (feature card 18px, auth and onboarding cards 24px); inputs
  12px; buttons and chips fully rounded.
- Transitions 150–250ms on colour and width only; `prefers-reduced-motion` turns them off.

## Layout

- **Desktop (1024px and up):** a 236px sidebar (Home, Certifications, Study, Practice, Progress,
  Resources; then Settings and, for admins, Admin; account and sign-out at the foot) that collapses to a
  76px icon rail (state kept in a cookie). A compact header holds the page title, search, certification
  switcher and avatar. Home uses a two-thirds / one-third split.
- **Phone:** a solid blue bottom bar (Home, Study, Practice, Progress, Profile). Profile opens a sheet
  with Settings, Certifications, Resources, Admin and Sign out. Safe-area insets are respected. No page may
  scroll sideways; the E2E suite checks every main page at 390px.
- Practice sets run full screen with navigation hidden.

## Components

`components/ui`: `Button` (primary, secondary, ghost, danger; sm, md, lg, icon), `Input`, `Textarea`,
`Select`, `Checkbox`, `Field` (label, hint and error wiring), `Panel`/`PanelHeader`/`PanelBody`,
`PageHeader`, `EmptyState`, `Stat`, `Badge`, `Notice`, `ProgressBar`, `Table`, `Dialog` (Radix) and
`SubmitButton`.

`components/cfx`: `SegmentedGauge`, `ProgressLine`, `ActivityHeatmap` (week, month and 6-month views with
accessible per-day labels), `AccuracyChart`, `WeeklyMinutesChart`, artwork, and small layout helpers
(`Section`, `Card`, `Pill`).

## Accessibility checklist

- Visible focus ring (`--focus`, 2px) on every interactive element, and a "Skip to content" link.
- Every form input has a `<label>`. `Field` ties hint and error text to the control with `aria-describedby`
  and sets `aria-invalid`; errors are announced (`role=alert`).
- State is never conveyed by colour alone (status icons have text; progress shows numbers; heatmap days
  have full text labels).
- Touch targets are at least 44px (inputs, buttons, chips, bottom bar items).
