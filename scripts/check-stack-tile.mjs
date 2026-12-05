#!/usr/bin/env node
/**
 * Stack tile guard (ticket #29).
 *
 * A home card without a Cover shows its stack ("Debezium → Kafka → ...") as the
 * visual. In the half-width cards the tile used to wrap onto two lines, which
 * made one card look unlike its neighbours. This guard loads the home page at
 * each width and fails if a tile wraps where it must fit, overflows its card, or
 * makes the page scroll sideways.
 *
 * Usage (through the harness, which serves the build and starts Chrome):
 *   node scripts/hero-harness.mjs scripts/check-stack-tile.mjs
 * or directly:
 *   node scripts/check-stack-tile.mjs <baseUrl> [--cdp http://127.0.0.1:9229]
 *
 * Exit codes:
 *   0  every tile fits at every width (or the home page has no Stack tile)
 *   1  a tile wraps, overflows, or widens the page
 *   2  the measurement itself was unusable
 */

// At these widths a tile must sit on one line. Phones are allowed to wrap: at
// 390px the smallest legible size still cannot fit a four-tool stack.
const ONE_LINE_WIDTHS = [768, 1024, 1440];
const WRAP_ALLOWED_WIDTHS = [390];

function parseArgs(argv) {
  const out = { base: null, cdp: "http://127.0.0.1:9229" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--cdp") out.cdp = argv[++i];
    else if (!argv[i].startsWith("--")) out.base = argv[i];
  }
  return out;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(cdp) {
  const res = await fetch(`${cdp}/json/list`);
  if (!res.ok) throw new Error(`CDP /json/list answered ${res.status}`);
  const page = (await res.json()).find((t) => t.type === "page" && t.webSocketDebuggerUrl);
  if (!page) throw new Error(`no page target at ${cdp}`);

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", () => reject(new Error("websocket connect failed")), { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result ?? {});
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = (nextId += 1);
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { ws, send };
}

// Waits for the project grid, freezes entry animations, then reports each tile.
// Lines are counted from the distinct tops of the tile's children, so a
// translate on the card moves every child alike and does not change the count.
const MEASURE_JS = String.raw`
(async () => {
  const deadline = Date.now() + 20000;
  while (!document.querySelector('a[href^="/projects/"]') && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!document.querySelector('a[href^="/projects/"]')) return JSON.stringify({ probe_ok: false });
  await document.fonts.ready;
  const s = document.createElement('style');
  s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}';
  document.head.appendChild(s);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const tiles = [...document.querySelectorAll('.bg-grid > p.font-mono')].map((p) => ({
    text: p.innerText.replace(/\s+/g, ' '),
    lines: new Set([...p.children].map((c) => Math.round(c.getBoundingClientRect().top))).size,
    fontPx: parseFloat(getComputedStyle(p).fontSize),
    overflows: p.scrollWidth > p.clientWidth + 1,
  }));
  return JSON.stringify({
    probe_ok: true,
    pageScrollsSideways: document.documentElement.scrollWidth > innerWidth,
    tiles,
  });
})()
`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.base) {
    console.error("usage: node scripts/check-stack-tile.mjs <baseUrl> [--cdp url]");
    return 2;
  }

  let cdp;
  try {
    cdp = await connect(args.cdp);
  } catch (err) {
    console.error(`FATAL: no usable Chrome DevTools endpoint at ${args.cdp} (${err.message})`);
    return 2;
  }
  const { ws, send } = cdp;
  await send("Page.enable");

  const failures = [];
  let measured = 0;
  console.log(`stack tile guard: ${args.base} via ${args.cdp}`);

  for (const width of [...WRAP_ALLOWED_WIDTHS, ...ONE_LINE_WIDTHS]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    const nav = await send("Page.navigate", { url: args.base });
    if (nav.errorText) {
      console.error(`FATAL: navigate failed at ${width}px: ${nav.errorText}`);
      ws.close();
      return 2;
    }
    await sleep(300);
    const res = await send("Runtime.evaluate", {
      expression: MEASURE_JS,
      awaitPromise: true,
      returnByValue: true,
    });
    const m = JSON.parse(res.result.value);
    if (!m.probe_ok) {
      console.error(`FATAL: the project grid never rendered at ${width}px`);
      ws.close();
      return 2;
    }

    if (m.pageScrollsSideways) failures.push(`${width}px: the page scrolls sideways`);
    for (const t of m.tiles) {
      measured += 1;
      console.log(
        `  ${String(width).padStart(5)}px  lines=${t.lines}  font=${t.fontPx.toFixed(1)}px  ${t.text}`,
      );
      if (t.overflows) failures.push(`${width}px: "${t.text}" overflows its card`);
      if (ONE_LINE_WIDTHS.includes(width) && t.lines > 1) {
        failures.push(`${width}px: "${t.text}" wraps onto ${t.lines} lines`);
      }
    }
  }

  await send("Emulation.clearDeviceMetricsOverride");
  ws.close();

  if (failures.length) {
    console.error(`\nFAIL: ${failures.length} problem(s)`);
    for (const f of failures) console.error(`  - ${f}`);
    return 1;
  }
  if (!measured) {
    console.log("\nPASS: no home card shows a Stack tile, so there is nothing to measure");
    return 0;
  }
  console.log("\nPASS: every Stack tile fits its card at every width");
  return 0;
}

process.exitCode = await main();
