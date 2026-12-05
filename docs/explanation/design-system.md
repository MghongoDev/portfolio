# The design system

The site is an editorial engineering portfolio. A recruiter decides in about thirty seconds whether David can build real data systems. The design serves that order: the name first, then the proof (Case Studies), then the numbers, then a way to get in touch.

The token values are in [Design tokens](../reference/design-tokens.md). This page explains the choices behind them.

## Dark, one accent

Ink background, paper text, one yellow-green Accent. The Accent marks what a visitor can act on (the primary button, links, arrows) and, on a Cover, the one figure that matters. When two things compete for the Accent, one of them loses it.

[ADR 0004](../adr/0004-design-redecoration.md) records why the site kept this identity rather than adopt another system wholesale.

## Copy earns its place

`AGENTS.md` sets the rule: cut taglines, helper text and secondary labels, and if a screen needs them to make sense, fix the layout. That is why:

- section headings have no eyebrow text above them;
- the previous and next links on a Case Study use arrows, not "Previous" and "Next" labels;
- the 404 page shows "404." with "Page not found" for screen readers only.

The Availability line is the exception that fits the rule. It tells a visitor something they need before they act: whether David wants to hear from them.

## The hero leads

The name is set at display size and nothing may crowd it. Three hero guards hold this in CI: the type scale ([ADR 0001](../adr/0001-editorial-hero-type-scale.md)), a grain that adds texture without lowering contrast ([ADR 0002](../adr/0002-hero-grain-texture.md)), and a chart kept to the bottom quarter ([ADR 0003](../adr/0003-hero-chart-recede.md)).

## Motion is physical, and brief

Entries use spring curves; the hero buttons, the last to arrive, settle about 1.2 s after load. Hover and press use a short ease. Loops are few: the cursor blink in the logo, the hero chart's scan dot, and the Availability line's pulse. With reduced motion set, reveals fade only and the loops stop.

The tool ticker that once ran under the hero was removed. It moved, but it repeated the capability chips further down and asked the eye to follow it for no new information.

## Covers are drawn, not exported

Light chart exports looked muddy on ink, so Covers are SVGs drawn with the tokens, using only figures the Case Study states. [ADR 0007](../adr/0007-themed-svg-covers.md) has the rules, including the band that keeps content visible in both card shapes.

## The grid stays even

Cards in one row share a height. The first home card spans the row, and if that leaves an odd number behind it, the last card spans too, so no card sits alone beside an empty column. A Case Study without a Cover shows its stack as the visual instead of a placeholder.

## What the audits check

[docs/ui-audit.md](../ui-audit.md) holds the taste baseline, the accepted changes and the open rows. [Run a UI audit](../how-to/run-a-ui-audit.md) has the method.
