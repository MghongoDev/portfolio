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

## Open rows

| Page | Viewport | Issue | Severity | Status |
|---|---|---|---|---|
| /experience, /resume | all | Both pages render the same `experience.json` timeline and the menu links to both. Proposal: drop Experience from the menu and redirect `/experience` to `/resume#experience`. | Med | L3 proposal, awaiting decision |
| Home, case studies | all | Cover images are white matplotlib/Power BI exports under a dark fade, and look muddy on the dark theme. Proposal: re-export them dark. | Med | L3 proposal, awaiting decision |
| All | — | `scripts/verify-hero-harness.mjs` finds no Chrome unless `CHROME_BIN` is set. Each guard passes with Playwright's Chromium. | Low | Open |

## Intended

Nothing marked intended yet.

## How it was checked

Production build on :3100. Eleven routes (including a 404) at 390, 640 (200% zoom of 1280), 768, 1024 and 1440px, measured for horizontal scroll, overflow, target size, text contrast, h1 count and missing names. The phone and tablet screenshots in `docs/audit/sweep/` were replaced on 2026-12-05: the earlier ones were all "site can't be reached" pages.

Not checked: real iOS Safari and Android devices, screen-reader output (only the markup was checked), and the PDF résumé.
