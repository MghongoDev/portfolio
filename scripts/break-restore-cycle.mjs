/**
 * The break-restore cycle every hero guard shares (tickets #22 and #23).
 * Decision records: docs/adr/0001, 0002 and 0003.
 *
 * A cycle runs its guard three times: once against the unbroken build, once
 * with the guard's own break flags, and once more with nothing broken. It
 * prints the three verdicts side by side and stands only when they read pass,
 * fail, pass. That is the only shape that shows a guard can go red: a guard
 * that has stopped seeing its violation passes the break step, and the cycle
 * fails.
 *
 * Every break goes through a flag the guard accepts and is injected into the
 * page when the guard measures, so a cycle never edits the source tree and
 * leaves nothing to restore.
 *
 * Each cycle script takes the same arguments as the guards, the base URL first
 * and then --cdp, and expects a server and Chrome to be running, the way
 * scripts/hero-harness.mjs leaves them.
 */

import { spawnSync } from "node:child_process";

/**
 * Reads the three exit codes. The break step must exit exactly 1: exit 2 means
 * the measurement itself failed, which says nothing about whether the guard can
 * see a violation.
 */
export function cycleVerdict({ baseline, broken, restored }) {
  if (baseline !== 0) {
    return { ok: false, reason: "The baseline was already red, so this cycle proves nothing." };
  }
  if (broken !== 1) {
    return { ok: false, reason: "The guard did not go red on the violation it was given." };
  }
  if (restored !== 0) {
    return { ok: false, reason: "The guard did not return to green after the restore." };
  }
  return { ok: true, reason: "The guard fails for the intended reason and recovers, so its green is evidence." };
}

function parseArgs(argv, usage) {
  const out = { base: null, cdp: "http://127.0.0.1:9229" };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--cdp") out.cdp = argv[++i];
    else if (!a.startsWith("--")) out.base = a;
  }
  if (!out.base) {
    console.error(usage);
    process.exit(2);
  }
  return out;
}

function runGuard(guard, args, extra = []) {
  const r = spawnSync(process.execPath, [guard, args.base, "--cdp", args.cdp, ...extra], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  return { code: r.status, text: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

const indent = (text) =>
  text
    .trimEnd()
    .split("\n")
    .map((l) => `          | ${l}`)
    .join("\n");

/**
 * Runs the cycle and returns the process exit code: 0 when it stands, 2 when it
 * does not.
 *
 *   guard       absolute path to the guard script
 *   breakFlags  the guard flags that force its violation
 *   breakLabel  what the break does, for the step line
 *   brokenTag   a short name for the broken verdict line
 *   usage       the usage line printed when the base URL is missing
 */
export function runCycle({ guard, breakFlags, breakLabel, brokenTag, usage, argv = process.argv.slice(2) }) {
  const args = parseArgs(argv, usage);

  // The baseline's output is printed in full: it is the guard's own
  // measurement, and CI shows it here instead of in a separate guard step.
  console.log("step 1/3  baseline: guard against the unbroken build");
  const baseline = runGuard(guard, args);
  console.log(indent(baseline.text));
  console.log(`          exit=${baseline.code}`);

  console.log(`\nstep 2/3  break: ${breakLabel}`);
  const broken = runGuard(guard, args, breakFlags);
  console.log(`          exit=${broken.code}`);

  console.log("\nstep 3/3  restore: guard again with nothing broken");
  const restored = runGuard(guard, args);
  console.log(`          exit=${restored.code}`);

  const col = (s) => s.padEnd(24);
  const mark = (ok) => (ok ? "PASS" : "FAIL");
  console.log("\n================ verdict ================");
  console.log(`${col("baseline (unbroken)")}exit=${baseline.code}  ${mark(baseline.code === 0)}`);
  console.log(`${col(`broken   (${brokenTag})`)}exit=${broken.code}  ${mark(broken.code === 1)}`);
  console.log(`${col("restored (unbroken)")}exit=${restored.code}  ${mark(restored.code === 0)}`);

  const v = cycleVerdict({ baseline: baseline.code, broken: broken.code, restored: restored.code });
  if (!v.ok) {
    console.error(`\n${v.reason}`);
    const evidence = baseline.code !== 0 ? baseline : broken.code !== 1 ? broken : restored;
    console.error(evidence.text.split("\n").slice(-14).join("\n"));
    return 2;
  }
  console.log(`\n${v.reason}`);
  return 0;
}
