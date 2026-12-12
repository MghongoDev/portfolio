#!/usr/bin/env node
/**
 * Break-restore cycle for the hero chart guard (ticket #12, completed by #23).
 * Decision record: docs/adr/0003-hero-chart-recede.md.
 *
 * Proves scripts/check-hero-chart.mjs can go red. The break step forces both
 * violations at once: --force-overlap stretches the canvas over the name, and
 * --force-animate keeps the canvas drawing under emulated reduced motion. If
 * either check went blind, its control inside the guard would stop tripping and
 * the guard would exit 2, which this cycle counts as a failure. The cycle itself
 * lives in scripts/break-restore-cycle.mjs.
 *
 * Usage:
 *   node scripts/hero-harness.mjs scripts/verify-hero-chart.mjs
 *   node scripts/verify-hero-chart.mjs <baseUrl> [--cdp url]
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runCycle } from "./break-restore-cycle.mjs";

process.exitCode = runCycle({
  guard: join(dirname(fileURLToPath(import.meta.url)), "check-hero-chart.mjs"),
  breakFlags: ["--force-overlap", "--force-animate"],
  breakLabel: "stretch the canvas over the name and keep it drawing under reduced motion",
  brokenTag: "overlap+motion",
  expect: [/chart overlaps the name/, /chart animates under reduced motion/],
});
