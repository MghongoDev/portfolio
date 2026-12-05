import { afterAll, describe, expect, it } from "vitest";
import http from "node:http";
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DEFAULT_CDP_PORT,
  DEFAULT_SERVER_PORT,
  TailBuffer,
  buildChildArgv,
  childCommand,
  parseArgs,
  playwrightChromes,
  portIsFree,
  resolveChrome,
  waitForFreePorts,
  waitForService,
} from "../scripts/hero-harness.mjs";

// The harness's own command line is proven by scripts/verify-hero-harness.mjs,
// which needs Chrome and a built app. These tests cover the parts that can be
// checked without either: how arguments are read, the one shape every hero
// script is run with, and the verdicts a dead service produces. They cannot
// catch a process that fails to die, which is why the live cycle exists.

describe("harness argument parsing", () => {
  it("defaults to the documented ports", () => {
    const spec = parseArgs(["scripts/check-hero-scale.mjs"]);
    expect(spec.serverPort).toBe(DEFAULT_SERVER_PORT);
    expect(spec.cdpPort).toBe(DEFAULT_CDP_PORT);
    expect(spec.script).toBe("scripts/check-hero-scale.mjs");
  });

  it("takes the script as the first positional and passes later flags through", () => {
    const spec = parseArgs([
      "scripts/check-hero-scale.mjs",
      "--widths",
      "375,768",
      "--variant",
      "clamp(4rem, 17.5vw, 12.75rem)",
    ]);
    expect(spec.script).toBe("scripts/check-hero-scale.mjs");
    expect(spec.passthrough).toEqual([
      "--widths",
      "375,768",
      "--variant",
      "clamp(4rem, 17.5vw, 12.75rem)",
    ]);
  });

  it("reads its own ports without swallowing the guard's flags", () => {
    const spec = parseArgs([
      "scripts/check-hero-grain.mjs",
      "--server-port",
      "3411",
      "--cdp-port",
      "9332",
      "--force-interactive",
    ]);
    expect(spec.serverPort).toBe(3411);
    expect(spec.cdpPort).toBe(9332);
    expect(spec.passthrough).toEqual(["--force-interactive"]);
  });

  it("flags help", () => {
    expect(parseArgs(["--help"]).help).toBe(true);
  });
});

describe("the child command", () => {
  it("runs every hero script with the same two arguments", () => {
    const argv = buildChildArgv(
      "scripts/check-hero-scale.mjs",
      "http://127.0.0.1:3311/",
      "http://127.0.0.1:9222",
      ["--widths", "375"],
    );
    expect(argv).toEqual([
      "scripts/check-hero-scale.mjs",
      "http://127.0.0.1:3311/",
      "--cdp",
      "http://127.0.0.1:9222",
      "--widths",
      "375",
    ]);
  });

  it("quotes an argument that contains a space", () => {
    expect(childCommand(["node", "a b"])).toBe('node "a b"');
  });
});

describe("chrome resolution", () => {
  it("prefers an explicit path that exists", () => {
    expect(resolveChrome(__filename)).toBe(__filename);
  });

  it("returns null when nothing it looks for exists", () => {
    const saved = process.env.CHROME_BIN;
    delete process.env.CHROME_BIN;
    try {
      expect(resolveChrome("definitely-not-a-browser-xyz")).toBeNull();
    } finally {
      if (saved) process.env.CHROME_BIN = saved;
    }
  });
});

// Each layout is the path Playwright 1.58 uses inside a chromium-<version>
// folder, written out here rather than imported, so a wrong table in the
// harness cannot agree with itself.
const LINUX_X64 = ["chrome-linux64", "chrome"];
const MAC_ARM64 = ["chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"];
const MAC_X64 = ["chrome-mac-x64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"];
const WIN_X64 = ["chrome-win64", "chrome.exe"];

const tempDirs: string[] = [];
afterAll(() => {
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
});

// Lays out a fake Playwright browser cache: one empty, executable binary per
// version, at the given layout.
function fakePlaywrightCache(versions: string[], layout = LINUX_X64) {
  const dir = mkdtempSync(join(tmpdir(), "pw-cache-"));
  tempDirs.push(dir);
  for (const v of versions) {
    const bin = join(dir, `chromium-${v}`, ...layout);
    mkdirSync(join(bin, ".."), { recursive: true });
    writeFileSync(bin, "");
    chmodSync(bin, 0o755);
  }
  return dir;
}

function applyEnv(vars: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

// Runs fn with only the given variables changed, then puts them back.
function withEnv(vars: Record<string, string | undefined>, fn: () => void) {
  const saved = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  applyEnv(vars);
  try {
    fn();
  } finally {
    applyEnv(saved);
  }
}

describe.runIf(process.platform === "linux")("chrome resolution from Playwright's cache", () => {
  it("finds Playwright's Chromium when no Chrome is on the path", () => {
    const cache = fakePlaywrightCache(["1255"]);
    withEnv({ PATH: "", CHROME_BIN: undefined, PLAYWRIGHT_BROWSERS_PATH: cache }, () => {
      expect(resolveChrome()).toBe(join(cache, "chromium-1255", ...LINUX_X64));
    });
  });

  it("picks the newest Chromium when the cache holds several", () => {
    const cache = fakePlaywrightCache(["987", "1255", "1100"]);
    withEnv({ PATH: "", CHROME_BIN: undefined, PLAYWRIGHT_BROWSERS_PATH: cache }, () => {
      expect(resolveChrome()).toBe(join(cache, "chromium-1255", ...LINUX_X64));
    });
  });

  it("lets CHROME_BIN and --chrome win over the cache", () => {
    const cache = fakePlaywrightCache(["1255"]);
    withEnv({ PATH: "", CHROME_BIN: __filename, PLAYWRIGHT_BROWSERS_PATH: cache }, () => {
      expect(resolveChrome()).toBe(__filename);
    });
    withEnv({ PATH: "", CHROME_BIN: undefined, PLAYWRIGHT_BROWSERS_PATH: cache }, () => {
      expect(resolveChrome(__filename)).toBe(__filename);
    });
  });

  it("names every way to supply a browser when none exists", () => {
    const empty = mkdtempSync(join(tmpdir(), "pw-empty-"));
    tempDirs.push(empty);
    const env: NodeJS.ProcessEnv = { ...process.env, PATH: "", PLAYWRIGHT_BROWSERS_PATH: empty };
    delete env.CHROME_BIN;
    const run = spawnSync(process.execPath, ["scripts/hero-harness.mjs", "scripts/check-hero-scale.mjs"], {
      env,
      encoding: "utf8",
    });
    const out = run.stderr + run.stdout;
    expect(run.status).toBe(2);
    expect(out).toMatch(/--chrome/);
    expect(out).toMatch(/CHROME_BIN/);
    expect(out).toMatch(/npx playwright install chromium/);
  });
});

describe("Playwright's Chromium on other platforms", () => {
  it.each<[NodeJS.Platform, NodeJS.Architecture, string[]]>([
    ["darwin", "arm64", MAC_ARM64],
    ["darwin", "x64", MAC_X64],
    ["win32", "x64", WIN_X64],
  ])("finds the %s %s build", (platform, arch, layout) => {
    const cache = fakePlaywrightCache(["1255"], layout);
    withEnv({ PLAYWRIGHT_BROWSERS_PATH: cache }, () => {
      const [first] = playwrightChromes(platform, arch);
      expect(first).toBe(join(cache, "chromium-1255", ...layout));
      expect(existsSync(first)).toBe(true);
    });
  });
});

describe("the log tail", () => {
  it("keeps only the last lines", () => {
    const buf = new TailBuffer(3);
    for (const line of ["a", "b", "c", "d", "e"]) buf.push(`${line}\n`);
    expect(buf.text()).toBe("...\nc\nd\ne");
  });

  it("does not add a blank line under a completed last line", () => {
    const buf = new TailBuffer(10);
    buf.push("only line\n");
    expect(buf.text()).toBe("only line");
  });
});

describe("port state", () => {
  it("reports a bound port as not free and a released one as free", async () => {
    const srv = net.createServer();
    await new Promise<void>((resolvePromise) => {
      srv.listen(0, "127.0.0.1", () => resolvePromise());
    });
    const { port } = srv.address() as net.AddressInfo;

    expect(await portIsFree(port)).toBe(false);

    await new Promise<void>((resolvePromise) => {
      srv.close(() => resolvePromise());
    });
    expect(await portIsFree(port)).toBe(true);
  });

  it("names a port that survived teardown", async () => {
    const srv = net.createServer();
    await new Promise<void>((resolvePromise) => {
      srv.listen(0, "127.0.0.1", () => resolvePromise());
    });
    const { port } = srv.address() as net.AddressInfo;

    const result = await waitForFreePorts([port], 300);
    expect(result.ok).toBe(false);
    expect(result.message).toContain(String(port));

    await new Promise<void>((resolvePromise) => {
      srv.close(() => resolvePromise());
    });
  });
});

describe("readiness", () => {
  it("names the service and prints its log tail when it never answers", async () => {
    const log = new TailBuffer();
    log.push("▲ Next.js 16.4.0\n- Local: http://localhost:59999\n");

    const result = await waitForService("http://127.0.0.1:59999/", 300, "the site server", log);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("the site server");
    expect(result.message).toContain("never came up");
    expect(result.message).toContain("Last log lines");
    expect(result.message).toContain("▲ Next.js 16.4.0");
  });

  it("does not mistake a squatter answering 404 for the service coming up", async () => {
    const srv = http.createServer((req, res) => {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not the app\n");
    });
    await new Promise<void>((resolvePromise) => {
      srv.listen(0, "127.0.0.1", () => resolvePromise());
    });
    const { port } = srv.address() as net.AddressInfo;

    const result = await waitForService(
      `http://127.0.0.1:${port}/`,
      400,
      "the site server",
      new TailBuffer(),
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("HTTP 404");

    await new Promise<void>((resolvePromise) => {
      srv.close(() => resolvePromise());
    });
  });

  it("fails at once when the process died before answering", async () => {
    const log = new TailBuffer();
    log.push("EADDRINUSE: port is already in use\n");

    // A real process that has already exited, so the guard reads its exitCode
    // instead of polling a live one for the full timeout.
    const proc = spawn(process.execPath, ["-e", "process.exit(1)"]);
    await new Promise<void>((resolvePromise) => {
      proc.on("close", () => resolvePromise());
    });

    const result = await waitForService(
      "http://127.0.0.1:59998/",
      60_000,
      "the site server",
      log,
      proc,
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("exited before it came up");
    expect(result.message).toContain("EADDRINUSE");
  });
});
