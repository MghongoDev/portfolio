# Run the hero guards

Run the hero guards after any change to the hero, the global CSS or the fonts. Each guard opens the production build in headless Chrome and fails if the hero regresses. Why the guards exist is in ADRs [0001](../adr/0001-editorial-hero-type-scale.md), [0002](../adr/0002-hero-grain-texture.md) and [0003](../adr/0003-hero-chart-recede.md).

## Run each guard

The guards serve the production build, so build first:

```bash
npm run build
node scripts/hero-harness.mjs scripts/check-hero-scale.mjs
node scripts/hero-harness.mjs scripts/check-hero-grain.mjs
node scripts/hero-harness.mjs scripts/check-hero-chart.mjs
node scripts/hero-harness.mjs scripts/check-stack-tile.mjs
```

A pass ends with `PASS:` and `harness: both ports free`.

| Guard | Fails when |
|---|---|
| `check-hero-scale` | the name or the line under it does not read cleanly at a tested width |
| `check-hero-grain` | the grain layer takes clicks, moves, or lowers text contrast |
| `check-hero-chart` | the chart reaches the name, or moves when the reader prefers reduced motion, at a tested width |
| `check-stack-tile` | a home Stack tile wraps at 768, 1024 or 1440, overflows its card, or makes the page scroll sideways |

## Prove the guards can fail

Each hero guard has a Break-restore cycle. CI runs these three commands, not the bare guards:

```bash
node scripts/hero-harness.mjs scripts/verify-hero-guard.mjs
node scripts/hero-harness.mjs scripts/verify-hero-grain.mjs
node scripts/hero-harness.mjs scripts/verify-hero-chart.mjs
```

A cycle runs its guard, runs it again with the guard's break flag, then runs it once more. It stands when the three verdicts read `PASS`, and exits 0. It exits 2 when the baseline is already red, when the guard misses the break or does not report each violation the break forced, or when the guard does not recover. The Stack tile guard has no cycle.

To check the harness itself, run `node scripts/verify-hero-harness.mjs`. It proves the harness names a service that never comes up, frees both ports after a failed run, and lets two runs share a machine.

## If Chrome is not found

The harness looks for `google-chrome`, `google-chrome-stable`, `chromium` and `chromium-browser` on your path, then for the newest Chromium in Playwright's browser cache. Set `PLAYWRIGHT_BROWSERS_PATH` if your cache is somewhere other than the default. If neither has a browser, the run stops with `no Chrome found`. Install one with `npx playwright install chromium`, or point the harness at a binary:

```bash
node scripts/hero-harness.mjs scripts/check-hero-scale.mjs --chrome /path/to/chrome
# or
CHROME_BIN=/path/to/chrome node scripts/verify-hero-harness.mjs
```

`--chrome` and `CHROME_BIN` always win over anything the harness finds itself.

## Other failures

- **The harness names a service that never came up, with its log tail.** Usually the build is missing or stale. Run `npm run build` again.
- **Two runs clash.** They should not: each run takes its own ports. Pass `--server-port` and `--cdp-port` to choose them.

## Why a Node script and not a GitHub Action

The same command has to run on a laptop and in CI. A composite GitHub Action runs only on GitHub.
