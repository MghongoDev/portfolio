#!/usr/bin/env node
/**
 * Break-restore cycle for the hero scale guard (ticket #10, run in CI by #22).
 * Decision record: docs/adr/0001-editorial-hero-type-scale.md.
 *
 * Proves scripts/check-hero-scale.mjs can go red. The control inside the guard
 * shows it can see a clip; this cycle shows it exits 1 for a real one and
 * returns to green after. The break forces the hero to a scale measured to clip
 * at 375px, through the guard's --variant flag. The cycle itself lives in
 * scripts/break-restore-cycle.mjs.
 *
 * Usage:
 *   node scripts/hero-harness.mjs scripts/verify-hero-guard.mjs
 *   node scripts/verify-hero-guard.mjs <baseUrl> [--cdp url]
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runCycle } from "./break-restore-cycle.mjs";

// The scale #10 replaced. Measured to clip at 375px, which is what makes it a
// valid break: the guard must go red for the intended reason.
const BAD_SCALE = "clamp(4rem, 17.5vw, 12.75rem)";

process.exitCode = runCycle({
  guard: join(dirname(fileURLToPath(import.meta.url)), "check-hero-scale.mjs"),
  breakFlags: ["--variant", BAD_SCALE],
  breakLabel: `force the hero to ${BAD_SCALE} (measured to clip at 375px)`,
  brokenTag: "clips",
  usage: "usage: node scripts/verify-hero-guard.mjs <baseUrl> [--cdp url]",
});
