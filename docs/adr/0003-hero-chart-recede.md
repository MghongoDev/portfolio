# 0003. Hero chart recedes behind the name

Date: 2026-10-23

Status: Accepted

## Context

The hero canvas filled the whole section. At every viewport the chart sat
behind the name and drew the eye away from it.

Measured against the shipped layout:

| viewport | canvas height | section height | canvas fill |
| --- | --- | --- | --- |
| 375px | 150px | 792px | 19% |
| 768px | 198px | 792px | 25% |
| 1024px | 207px | 893px | 23% |
| 1440px | 214px | 920px | 23% |
| 1920px | 214px | 920px | 23% |

The canvas was `absolute inset-0 h-full w-full`. It covered the whole hero,
so the name never led.

## Decision

Shrink the canvas to the bottom quarter of the hero.

Change the canvas class to `absolute inset-x-0 bottom-0 h-[25%] w-full`.

The chart now sits in a strip below the name. It reads as texture, not a
competing focal point.

## Consequences

The chart is no longer the first thing seen. The name leads at every
viewport. The chart still anchors the bottom of the hero and keeps the
page from feeling empty.

Two trade-offs are accepted:

- The chart has less room to breathe on small screens. At 375px it is
  198px tall, which is enough for the line and its glow, but little more.
- On very tall viewports the chart is a thin strip. That is the point, but
  it means the hero's lower third is quieter than before.

## Verification

`scripts/check-hero-chart.mjs` measures the production build through the
Chrome DevTools Protocol at 375, 768, 1024, 1440 and 1920px. It makes two
checks at each viewport:

- The canvas must not overlap the name.
- The canvas must hold still when the reader prefers reduced motion. The
  guard emulates `prefers-reduced-motion: reduce` through CDP before the
  page loads, samples the canvas pixels twice a second apart, and fails if
  the samples differ. Because the media is emulated, the check also runs on
  a CI runner, which prefers nothing. The guard reads the preference back
  from the page and exits 2 if the page did not see it.

Each check has a control, and both controls run at every viewport. The
overlap control stretches the canvas over the name and requires the overlap
check to trip. The motion control reloads the page with motion allowed and
requires the two samples to differ. If either control fails to trip at any
viewport, the guard exits 2, because a check that cannot see its violation
proves nothing.

Two flags force the violations, so the guard exits 1. `--force-overlap`
stretches the canvas over the name. `--force-animate` keeps drawing on the
canvas under reduced motion. Both work inside the page; neither edits the
source.

`scripts/verify-hero-chart.mjs` is the break-restore cycle. It runs the guard
against the build, then with both flags, then again with nothing forced. It
prints the three verdicts side by side and exits 2 unless they read pass,
fail, pass. The break step must also report both violations: one flag
alone would make the guard exit 1, so a flag that stopped working would
otherwise go unnoticed.

CI runs the cycle through `scripts/hero-harness.mjs`, which starts the
production server and headless Chrome and stops both whatever the verdict:

```bash
node scripts/hero-harness.mjs scripts/verify-hero-chart.mjs
```
