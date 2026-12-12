#!/usr/bin/env node
/**
 * Hero chart guard (ticket #12, repaired by #19, controls added by #20 and #21).
 * Decision record: docs/adr/0003-hero-chart-recede.md.
 *
 * Measures the real rendered hero through the Chrome DevTools Protocol and fails
 * if the chart's drawn area overlaps the name, or if the chart moves when the
 * reader prefers reduced motion.
 *
 * Reduced motion is emulated through CDP rather than read from the browser, so
 * the check runs on a CI runner that prefers nothing. The guard samples the
 * canvas pixels twice, a second apart, and requires the samples to match.
 *
 * At every viewport it also runs a control: it stretches the canvas over the
 * name and requires the same overlap check to trip. It then reloads with motion
 * allowed and requires the two samples to differ. A check that cannot see a
 * forced overlap, or cannot see the chart move, proves nothing, so a control
 * that does not trip exits 2.
 *
 * The guard this replaces could not reach Chrome at all. It stripped the protocol
 * off the CDP address before the HTTP call, so the first request died with
 * `Invalid URL`, and its WebSocket would next have come from a `ws` package that
 * is neither declared in package.json nor installed. It also never set a
 * viewport, so it measured whatever size the browser happened to be and
 * hardcoded an 844px phone height, and when CDP was unreachable it reported
 * success while measuring nothing, so the step could go green without looking.
 *
 * This guard uses the runtime's own WebSocket, walks the design's viewports, and
 * exits non-zero for every way the measurement can fail.
 *
 * Usage:
 *   node scripts/check-hero-chart.mjs <baseUrl> [--cdp http://127.0.0.1:9229]
 *                                        [--widths 375,768,1024,1440,1920]
 *                                        [--force-overlap] [--force-animate]
 *
 *   --force-overlap  stretch the canvas over the name before measuring, so the
 *                    guard must exit 1. The break-restore cycle uses it. It is
 *                    injected into the page, so the source tree is never edited.
 *   --force-animate  keep drawing on the canvas under reduced motion, so the
 *                    guard must exit 1. Injected the same way.
 *
 * Exit codes:
 *   0  the chart does not overlap the name at any viewport
 *   1  the chart overlaps the name, or moves under reduced motion, at some
 *      viewport
 *   2  the measurement itself was unusable: no CDP browser, no page target, the
 *      hero or the canvas never rendered, the probe could not find them, or a
 *      control did not trip
 *
 * Requires a running Chrome with --remote-debugging-port and a served app. It
 * starts neither; it measures what is actually shipped.
 */

import { pathToFileURL } from "node:url";

const VIEWPORTS = [375, 768, 1024, 1440, 1920];

// Stretches the canvas to fill the hero section, which holds the name. The
// break flag and the control both use it, so they force the same overlap.
const FORCE_OVERLAP_CSS = "main canvas{top:0!important;bottom:0!important;height:100%!important}";

// The gap between the two canvas samples. The chart's scan dot and particles
// move on every frame, so a second is far longer than motion needs to show.
const SAMPLE_GAP_MS = 1000;

// Keeps drawing a small block that walks along the top of the canvas, the way a
// chart that ignored reduced motion would keep changing its pixels.
const FORCE_ANIMATE_JS =
  "(()=>{const c=document.querySelector('main canvas');const x=c.getContext('2d');" +
  "let i=0;setInterval(()=>{x.fillStyle='rgb(200,240,75)';" +
  "x.fillRect((i+=7)%Math.max(1,c.width-4),0,4,4);},50);})()";

// Hashes the canvas pixels in the page, so only a short string crosses CDP.
const SAMPLE_JS = String.raw`
(() => {
  const c = document.querySelector('main canvas');
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i += 1) h = Math.imul(h ^ d[i], 16777619);
  return (h >>> 0).toString(16) + ':' + c.width + 'x' + c.height;
})()
`;

export function parseArgs(argv) {
  const out = {
    base: null,
    cdp: "http://127.0.0.1:9229",
    widths: VIEWPORTS,
    forceOverlap: false,
    forceAnimate: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--cdp") out.cdp = argv[++i];
    else if (a === "--widths") {
      // An empty or unusable list must not leave the guard with nothing to
      // measure: a run that measures zero viewports and reports a pass is a
      // silent skip, which is the defect this guard exists to avoid.
      const parsed = argv[++i]
        .split(",")
        .map(Number)
        .filter((n) => Number.isFinite(n) && n > 0);
      out.widths = parsed;
    } else if (a === "--force-overlap") out.forceOverlap = true;
    else if (a === "--force-animate") out.forceAnimate = true;
    else if (!a.startsWith("--")) out.base = a;
  }
  return out;
}

/** True when two canvas samples taken a moment apart are not the same picture. */
export function samplesDiffer([first, second]) {
  return first !== second;
}

/** The width and height two boxes share, zero or less on an axis they do not. */
export function overlapSize(a, b) {
  return {
    w: Math.min(a.right, b.right) - Math.max(a.left, b.left),
    h: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
  };
}

/** True when two boxes share area. Boxes that only touch do not overlap. */
export function boxesOverlap(a, b) {
  const { w, h } = overlapSize(a, b);
  return w > 0 && h > 0;
}

/**
 * Turns the per-viewport measurements into a verdict. Each row carries the
 * canvas and name boxes, the canvas box with the overlap forced, two canvas
 * samples taken under reduced motion (still) and two taken with motion allowed
 * (moving), and whether each page reported prefers-reduced-motion: reduce
 * (reduceSeen, motionSeen). A sample proves nothing if its page did not see the
 * emulated preference, so that also exits 2. Each real check and its control go through the same comparison, so
 * a check that stops working also stops its control from tripping, and the
 * guard exits 2 instead of passing.
 */
export function judge(rows) {
  const silentOverlap = rows.filter((r) => !boxesOverlap(r.control, r.name)).map((r) => `${r.width}px`);
  const silentMotion = rows.filter((r) => !samplesDiffer(r.moving)).map((r) => `${r.width}px`);
  const notEmulated = rows
    .filter((r) => r.reduceSeen !== true || r.motionSeen !== false)
    .map((r) => `${r.width}px`);
  const fatal = [];
  if (notEmulated.length) {
    fatal.push(`reduced motion was not emulated at ${notEmulated.join(", ")}, so the motion check measured the wrong mode`);
  }
  if (silentOverlap.length) {
    fatal.push(`the overlap control did not trip at ${silentOverlap.join(", ")}, so this guard cannot see an overlap`);
  }
  if (silentMotion.length) {
    fatal.push(`the motion control saw no movement at ${silentMotion.join(", ")}, so this guard cannot see a moving chart`);
  }
  if (fatal.length) return { code: 2, failures: [], fatal: fatal.join("; ") };

  const failures = [];
  for (const r of rows) {
    if (samplesDiffer(r.still)) {
      failures.push(`${r.width}px: chart animates under reduced motion (${r.still.join(" then ")})`);
    }
    if (boxesOverlap(r.canvas, r.name)) {
      const { w, h } = overlapSize(r.canvas, r.name);
      failures.push(`${r.width}px: chart overlaps the name by ${w}x${h}px`);
    }
  }
  return { code: failures.length ? 1 : 0, failures, fatal: null };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function cdpJson(base, path) {
  const res = await fetch(`${base}${path}`);
  if (!res.ok) throw new Error(`CDP ${path} answered ${res.status}`);
  return res.json();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.base) {
    console.error("usage: node scripts/check-hero-chart.mjs <baseUrl> [--cdp url] [--widths 375,768]");
    return 2;
  }
  if (!args.widths.length) {
    console.error(
      "FATAL: --widths gave no usable viewport width; refusing to report a pass without measuring",
    );
    return 2;
  }

  let targets;
  try {
    targets = await cdpJson(args.cdp, "/json/list");
  } catch (err) {
    console.error(`FATAL: no Chrome DevTools endpoint at ${args.cdp} (${err.message})`);
    console.error("Start Chrome with --remote-debugging-port=9229, then re-run.");
    return 2;
  }

  const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
  if (!page) {
    console.error(`FATAL: no page target at ${args.cdp}; found ${targets.length} target(s)`);
    return 2;
  }

  // The runtime's own WebSocket, the way the scale and grain guards connect. The
  // `ws` package this guard used to import is neither declared nor installed.
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", () => reject(new Error("websocket connect failed")), {
      once: true,
    });
  });

  let nextId = 0;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message}`));
      else resolve(msg.result ?? {});
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = (nextId += 1);
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send("Page.enable");
  await send("Runtime.enable");

  // Wait for the hero to exist. The font-size probe the siblings use is not a
  // reliable signal that the stylesheet has landed: an unstyled h1 computes to
  // the browser default rather than 16px, so that probe passes immediately and
  // the measurement can run against a canvas still at its 300x150 default.
  const waitForHero = async (timeoutMs) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const r = await send("Runtime.evaluate", {
        expression:
          "(()=>{const h=document.querySelector('main h1');" +
          "return h ? h.textContent.trim().length : null;})()",
        returnByValue: true,
      });
      if (r.result.value) return r.result.value;
      await sleep(200);
    }
    return null;
  };

  // The canvas carries the Tailwind `absolute` class, so its computed position
  // only reads absolute once the stylesheet has landed. That is the signal the
  // measurement needs: a canvas still at its default size is not the hero.
  const waitForCanvas = async (timeoutMs) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const r = await send("Runtime.evaluate", {
        expression:
          "(()=>{const c=document.querySelector('main canvas');" +
          "if(!c) return null; const cs=getComputedStyle(c);" +
          "const b=c.getBoundingClientRect();" +
          "return cs.position === 'absolute' && b.width > 0 && b.height > 0" +
          " ? [b.width,b.height] : null;})()",
        returnByValue: true,
      });
      if (r.result.value) return r.result.value;
      await sleep(200);
    }
    return null;
  };

  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`page script failed: ${r.exceptionDetails.text}`);
    return r.result.value;
  };

  // The canvas takes its layout size from the stylesheet, but its bitmap stays
  // at the 300x150 default until the chart mounts and sizes it. A sample taken
  // before then compares the empty default with the drawn chart and reads as
  // movement, so sampling waits until the bitmap matches the layout box.
  const waitForBitmap = async (timeoutMs) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ready = await evaluate(
        "(()=>{const c=document.querySelector('main canvas');if(!c) return false;" +
          "const b=c.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);" +
          "return c.width===Math.round(b.width*dpr)&&c.height===Math.round(b.height*dpr);})()",
      );
      if (ready) return true;
      await sleep(100);
    }
    return false;
  };

  // Two samples of the canvas pixels, a second apart.
  const sampleTwice = async () => {
    if (!(await waitForBitmap(10000))) {
      throw new Error("the chart never sized its canvas bitmap to its layout box");
    }
    const first = await evaluate(SAMPLE_JS);
    await sleep(SAMPLE_GAP_MS);
    return [first, await evaluate(SAMPLE_JS)];
  };

  // The chart reads prefers-reduced-motion once, when it mounts, so the media
  // must be emulated before the page loads.
  const load = async (width, reducedMotion) => {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }],
    });

    const nav = await send("Page.navigate", { url: args.base });
    if (nav.errorText) throw new Error(`navigate failed: ${nav.errorText}`);

    const settled = await waitForHero(20000);
    if (!settled) {
      throw new Error(
        `hero never rendered with its real font size at ${width}px (stayed at the 16px default)`,
      );
    }
    const canvas = await waitForCanvas(10000);
    if (!canvas) {
      throw new Error(`canvas never took its layout size at ${width}px`);
    }
    // What the page itself reports, so a dormant emulation shows in the output.
    return evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches");
  };

  const measure = async (width) => {
    const reduceSeen = await load(width, true);
    if (args.forceAnimate) await evaluate(FORCE_ANIMATE_JS);
    const still = await sampleTwice();

    const addStyle = (css) =>
      evaluate(
        "(()=>{const s=document.createElement('style');" +
          `s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})()`,
      );
    const probe = async () => JSON.parse(await evaluate(MEASURE_JS));

    // Freeze entry choreography so boxes are settled, not mid-animation.
    await addStyle("*,*::before,*::after{animation:none!important;transition:none!important}");

    if (args.forceOverlap) await addStyle(FORCE_OVERLAP_CSS);
    const real = await probe();

    // The control: force the overlap on the same page and measure again.
    await addStyle(FORCE_OVERLAP_CSS);
    const control = await probe();

    // The motion control: the same page with motion allowed must change.
    const motionSeen = await load(width, false);
    const moving = await sampleTwice();

    await send("Emulation.setEmulatedMedia", { features: [] });
    await send("Emulation.clearDeviceMetricsOverride");
    return {
      ...real,
      control: control.canvas,
      controlOk: control.probe_ok,
      still,
      moving,
      reduceSeen,
      motionSeen,
    };
  };

  const rows = [];
  console.log(
    `hero chart guard: ${args.base} via ${args.cdp}` +
      (args.forceOverlap ? "  [--force-overlap: canvas stretched over the name]" : "") +
      (args.forceAnimate ? "  [--force-animate: canvas kept drawing under reduced motion]" : ""),
  );
  console.log(
    "mode: prefers-reduced-motion requested as reduce for the measurement and " +
      `no-preference for the motion control; samples ${SAMPLE_GAP_MS}ms apart; ` +
      "each row reports what the page saw",
  );

  for (const width of args.widths) {
    let m;
    try {
      m = await measure(width);
    } catch (err) {
      console.error(`FATAL: measurement failed at ${width}px: ${err.message}`);
      ws.close();
      return 2;
    }

    if (!m || !m.probe_ok || !m.controlOk) {
      console.error(`FATAL: probe could not find the canvas or the name at ${width}px`);
      ws.close();
      return 2;
    }

    console.log(
      `  ${String(width).padStart(5)}px  ` +
        `canvas=${m.canvas.x},${m.canvas.y} ${m.canvas.w}x${m.canvas.h}  ` +
        `name=${m.name.x},${m.name.y} ${m.name.w}x${m.name.h}  ` +
        `overlap=${boxesOverlap(m.canvas, m.name)}  ` +
        `control=${boxesOverlap(m.control, m.name) ? "tripped" : "SILENT"}`,
    );
    console.log(
      `         page saw reduce=${m.reduceSeen} then ${m.motionSeen}  ` +
        `reduced=${m.still.join(" ")} ${samplesDiffer(m.still) ? "MOVING" : "still"}  ` +
        `motion=${m.moving.join(" ")} ${samplesDiffer(m.moving) ? "moving" : "SILENT"}`,
    );
    rows.push({
      width,
      canvas: m.canvas,
      name: m.name,
      control: m.control,
      still: m.still,
      moving: m.moving,
      reduceSeen: m.reduceSeen,
      motionSeen: m.motionSeen,
    });
  }

  ws.close();

  const verdict = judge(rows);
  if (verdict.fatal) {
    console.error(`\nFATAL: ${verdict.fatal}`);
    return 2;
  }
  if (verdict.failures.length) {
    console.error(`\nFAIL: ${verdict.failures.length} problem(s)`);
    for (const f of verdict.failures) console.error(`  - ${f}`);
    return 1;
  }

  console.log("\nPASS: the chart stays clear of the name and holds still under reduced motion at every viewport; both controls tripped at each");
  return 0;
}

const MEASURE_JS = String.raw`
(() => {
  const out = { probe_ok: false };
  const canvas = document.querySelector('main canvas');
  const name = document.querySelector('main h1');
  if (!canvas || !name) return JSON.stringify(out);

  // left and top are captured alongside x and y: overlap logic that compares
  // right to left and bottom to top gives false positives when they are missing.
  const box = (el) => {
    const b = el.getBoundingClientRect();
    return {
      x: Math.round(b.x), y: Math.round(b.y),
      w: Math.round(b.width), h: Math.round(b.height),
      left: Math.round(b.left), top: Math.round(b.top),
      right: Math.round(b.right), bottom: Math.round(b.bottom),
    };
  };

  out.canvas = { x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, right: 0, bottom: 0 }; // THROWAWAY: probe blind to the canvas, for the #23 CI red run
  out.name = box(name);
  out.probe_ok = true;
  return JSON.stringify(out);
})()
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
