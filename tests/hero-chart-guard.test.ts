import { describe, expect, it } from "vitest";
import { boxesOverlap, judge, parseArgs } from "../scripts/check-hero-chart.mjs";

// Issues #20 and #21; decision record docs/adr/0003-hero-chart-recede.md.
// The chart guard measures a live page through CDP, which these tests cannot
// reach. They cover the parts that decide the verdict once the boxes are in:
// how flags are read, when two boxes overlap, and which exit code a set of
// measurements earns. The live red runs are recorded on issues #20 and #21.

const box = (left: number, top: number, w: number, h: number) => ({
  x: left,
  y: top,
  w,
  h,
  left,
  top,
  right: left + w,
  bottom: top + h,
});

const name = box(24, 300, 300, 100);
const clearCanvas = box(0, 650, 400, 200);
const overCanvas = box(0, 0, 400, 900);

const row = (overrides: Record<string, unknown> = {}) => ({
  width: 375,
  canvas: clearCanvas,
  name,
  control: overCanvas,
  still: ["a1", "a1"],
  moving: ["b1", "b2"],
  reduceSeen: true,
  motionSeen: false,
  ...overrides,
});

describe("chart guard flags", () => {
  it("reads --force-overlap", () => {
    expect(parseArgs(["http://x/", "--force-overlap"]).forceOverlap).toBe(true);
    expect(parseArgs(["http://x/"]).forceOverlap).toBe(false);
  });

  it("reads --force-animate", () => {
    expect(parseArgs(["http://x/", "--force-animate"]).forceAnimate).toBe(true);
    expect(parseArgs(["http://x/"]).forceAnimate).toBe(false);
  });
});

describe("boxesOverlap", () => {
  it("sees a canvas that covers the name", () => {
    expect(boxesOverlap(overCanvas, name)).toBe(true);
  });

  it("does not count boxes that only touch", () => {
    expect(boxesOverlap(box(0, 400, 400, 100), name)).toBe(false);
  });
});

describe("judge", () => {
  it("passes when the canvas is clear and the control trips at every viewport", () => {
    expect(judge([row(), row({ width: 1920 })]).code).toBe(0);
  });

  it("fails with 1 when the canvas overlaps the name", () => {
    const v = judge([row({ canvas: overCanvas })]);
    expect(v.code).toBe(1);
    expect(v.failures[0]).toMatch(/375px: chart overlaps the name/);
  });

  it("exits 2 when the overlap control does not trip at some viewport", () => {
    const v = judge([row(), row({ width: 768, control: clearCanvas })]);
    expect(v.code).toBe(2);
    expect(v.fatal).toMatch(/768px/);
  });

  it("fails with 1 when the canvas changes under reduced motion", () => {
    const v = judge([row({ width: 1440, still: ["a1", "a2"] })]);
    expect(v.code).toBe(1);
    expect(v.failures[0]).toMatch(/1440px: chart animates under reduced motion/);
  });

  it("exits 2 when the motion control sees no movement with motion allowed", () => {
    const v = judge([row({ width: 1024, moving: ["b1", "b1"] })]);
    expect(v.code).toBe(2);
    expect(v.fatal).toMatch(/motion control.*1024px/);
  });

  it("exits 2 when the page did not see the emulated reduced motion", () => {
    // A still canvas proves nothing if the chart never saw the preference.
    const v = judge([row({ width: 375, reduceSeen: false })]);
    expect(v.code).toBe(2);
    expect(v.fatal).toMatch(/reduced motion was not emulated at 375px/);
  });

  it("exits 2 when the motion control page still prefers reduced motion", () => {
    const v = judge([row({ width: 768, motionSeen: true })]);
    expect(v.code).toBe(2);
    expect(v.fatal).toMatch(/768px/);
  });
});
