# 0007. Covers are SVGs drawn in the site palette

Date: 2026-12-06

Status: Accepted

## Context

Two Covers were light raster exports: SignalTel's white matplotlib chart and Tembo's Power BI screenshot. Cards lay a dark fade over raster Covers so their text reads. Over a white image the fade turned muddy, and the cards looked unfinished next to MarketFeed's dark Cover.

The UI audit of 2026-12-05 listed this as an open row (`docs/ui-audit.md`).

## Decision

- Covers are SVGs in `public/assets/<project>/cover.svg`, drawn with the design tokens: ink-3 ground, the 80px grid, paper text, accent for the one figure that matters.
- Every figure on a Cover comes from the Case Study's own text. A Cover adds no new numbers.
- Content stays between y 190 and y 810 of the 1600 × 1000 view box. The 16:10 card shows all of it; the 21:9 wide card shows the middle 686 units.
- The dark fade applies to raster Covers only.
- A raster Cover is allowed once it is checked dark. `tests/projects.test.ts` holds the list; today it is MarketFeed's `medallion-carousel.png`.
- The original charts stay in the Case Study bodies as evidence of the work.

## Alternatives considered

- **Re-export the charts with a dark style.** Rejected: the Power BI report cannot be restyled from here, and a re-export would still be a raster that blurs on large screens.
- **CSS filters (invert, hue-rotate).** Rejected: they turn the charts' own colours wrong.
- **No Covers.** Rejected: a wall of Stack tiles gives the eye nowhere to land.

## Consequences

- Next.js serves `.svg` sources unoptimized, so the Covers need no image config.
- SVG text uses system fonts: an `<img>` cannot load the site's web fonts. The mono stack is `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
- A new Case Study needs a Cover drawn to these rules, or it shows a Stack tile.
