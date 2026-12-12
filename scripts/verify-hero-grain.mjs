#!/usr/bin/env node
/**
 * Break-restore cycle for the hero grain guard (ticket #11, run in CI by #22).
 * Decision record: docs/adr/0002-hero-grain-texture.md.
 *
 * Proves scripts/check-hero-grain.mjs can go red. The break forces the grain to
 * accept pointer events through the guard's --force-interactive flag. The cycle
 * itself lives in scripts/break-restore-cycle.mjs.
 *
 * Usage:
 *   node scripts/hero-harness.mjs scripts/verify-hero-grain.mjs
 *   node scripts/verify-hero-grain.mjs <baseUrl> [--cdp url]
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runCycle } from "./break-restore-cycle.mjs";

process.exitCode = runCycle({
  guard: join(dirname(fileURLToPath(import.meta.url)), "check-hero-grain.mjs"),
  breakFlags: ["--force-interactive"],
  breakLabel: "force the grain to accept pointer events",
  brokenTag: "interactive",
  usage: "usage: node scripts/verify-hero-grain.mjs <baseUrl> [--cdp url]",
});
