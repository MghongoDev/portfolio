import { describe, expect, it } from "vitest";
import { cycleVerdict } from "../scripts/break-restore-cycle.mjs";

// Issues #22 and #23; decision records docs/adr/0001, 0002 and 0003.
// The cycles themselves need Chrome and a built app. These tests cover the
// verdict they reach from the three exit codes, which decides whether CI goes
// red. The live red runs are recorded on issues #22 and #23.

describe("cycleVerdict", () => {
  it("stands when the guard passes, fails on the break, and passes again", () => {
    expect(cycleVerdict({ baseline: 0, broken: 1, restored: 0 }).ok).toBe(true);
  });

  it("proves nothing when the baseline is already red", () => {
    const v = cycleVerdict({ baseline: 1, broken: 1, restored: 0 });
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/baseline was already red/);
  });

  it("fails when the guard does not go red on the break", () => {
    const v = cycleVerdict({ baseline: 0, broken: 0, restored: 0 });
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/did not go red/);
  });

  it("fails when the break is red for the wrong reason", () => {
    // Exit 2 means the measurement itself failed, not that the guard saw the
    // violation, so it does not count as the guard going red.
    expect(cycleVerdict({ baseline: 0, broken: 2, restored: 0 }).ok).toBe(false);
  });

  it("fails when the guard does not recover after the restore", () => {
    const v = cycleVerdict({ baseline: 0, broken: 1, restored: 1 });
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/did not return to green/);
  });

  it("fails when the break goes red without every violation it forced", () => {
    // Two flags forced together: if one stopped working, the other alone would
    // still make the guard exit 1. Each forced violation must show in the output.
    const v = cycleVerdict({
      baseline: 0,
      broken: 1,
      restored: 0,
      brokenText: "- 375px: chart overlaps the name by 10x10px",
      expect: [/chart overlaps the name/, /chart animates under reduced motion/],
    });
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/chart animates under reduced motion/);
  });

  it("stands when the break output shows every forced violation", () => {
    const v = cycleVerdict({
      baseline: 0,
      broken: 1,
      restored: 0,
      brokenText: "chart overlaps the name\nchart animates under reduced motion",
      expect: [/chart overlaps the name/, /chart animates under reduced motion/],
    });
    expect(v.ok).toBe(true);
  });
});
