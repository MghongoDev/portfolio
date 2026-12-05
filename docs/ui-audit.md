# UI audit

The next audit starts from **Open rows**.

## Taste baseline (2026-12-05)

- **Who and why:** recruiters and hiring managers deciding in about 30 seconds whether David can build real data systems.
- **Character:** an editorial engineering portfolio. Calm, dark, precise; the numbers do the selling.
- **At its best:** one big name, then proof (case studies), then the metrics. Motion only adds polish. Anything that looks unfinished or uneven weakens the claim that the work is rigorous.

## Accepted (2026-12-05)

| Commit | Change |
|---|---|
| `4d060b3` | Tablet menu works at 768–1023px; phone link dials the real number; 404 has an h1; 44px back link; prev/next arrows; spacing and dead CSS cleanup |
| `09cd779` | Wide case-study tables scroll inside a labelled region (L2) |
| `f2d338b` | Home grid: equal-height cards, odd last card spans the row, stack tile replaces the `{ }` placeholder (L2) |

Before and after screenshots are in `docs/audit/2026-12-05/`.

## Accepted (2026-12-06)

| Commit | Change |
|---|---|
| `979fcbc` | `/experience` merged into `/resume#experience` with a 308 ([ADR 0005](adr/0005-merge-experience-into-resume.md)) |
| `8aa6635` | Dark SVG Covers for SignalTel and Tembo ([ADR 0007](adr/0007-themed-svg-covers.md)) |
| `48a1b53` | AI monitor Case Study, Home Case Study flag, Duebell and Thusfar on `/projects`, Availability line, ticker removed ([ADR 0006](adr/0006-showcase-selection.md)) |
| (this commit) | Fineract gets a drawn Cover from a measured run: 30 of 30 changes reached ClickHouse in under a second, 8 of 8 tables reconcile. No home card now shows a Stack tile. |

Screenshots: `docs/audit/2026-12-06/`.

## Open rows

None.

Closed on 2026-12-06: the duplicated Experience timeline and the muddy chart Covers, the hero guards needing `CHROME_BIN` (#30, `38cab81`), and the Fineract Stack tile wrapping on desktop (#29, `4a84714`; screenshots `home-stack-tile-*.png`; held by the `check-stack-tile` guard).

## Intended

Nothing marked intended yet.

## How it was checked

Production build on :3100. Eleven routes (including a 404) at 390, 640 (200% zoom of 1280), 768, 1024 and 1440px, measured for horizontal scroll, overflow, target size, text contrast, h1 count and missing names. The phone and tablet screenshots in `docs/audit/sweep/` were replaced on 2026-12-05: the earlier ones were all "site can't be reached" pages.

Not checked: real iOS Safari and Android devices, screen-reader output (only the markup was checked), and the PDF résumé.
