# Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run build` | Production build into `.next/` |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests: content pipeline, front-matter, home and featured lists, Covers, hero harness, chart guard verdict, Break-restore cycle verdict |
| `npm run test:routes` | Build, serve in-process on port 3311, and check every route |
| `npm run test:smoke` | Check every route against an existing build, without rebuilding |
| `node scripts/hero-harness.mjs scripts/<guard>.mjs` | Run one hero guard. See [Run the hero guards](../how-to/run-the-hero-guards.md). |
| `node scripts/hero-harness.mjs scripts/verify-hero-<guard>.mjs` | Run a hero guard's Break-restore cycle: `verify-hero-guard` for the type scale, `verify-hero-grain`, `verify-hero-chart` |
| `node scripts/verify-hero-harness.mjs` | Check the hero harness itself |

## Environment variables

| Variable | Used by | Effect |
|---|---|---|
| `SMOKE_BASE_URL` | `npm run test:smoke` | Check a running site, such as the live one, instead of serving the local build |
| `CHROME_BIN` | hero harness | Chrome binary to launch; wins over the lookup |
| `PLAYWRIGHT_BROWSERS_PATH` | hero harness | Where to look for Playwright's Chromium, if not the default cache |

The site itself reads no environment variables.
