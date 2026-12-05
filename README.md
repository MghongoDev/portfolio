# Portfolio

The personal site of David Mwandairo at [dmwandairo.vercel.app](https://dmwandairo.vercel.app). It presents data engineering, analytics and AI work as Case Studies, to win interviews for data and AI engineering roles.

Content lives as Markdown and JSON in this repo. There is no CMS and no database.

## Quick start

You need Node.js and npm. CI runs Node 24.

```bash
npm install
npm run dev      # http://localhost:3000
```

To check a change before you push it:

```bash
npm test             # content pipeline tests
npm run lint
npm run test:routes  # build, serve, and check every route over HTTP
```

If `npm run build` stops with a Next.js security notice, run it again; the second run completes.

## What the site has

| Route | What it shows |
|---|---|
| `/` | The name, the Availability line, four Home Case Studies, headline metrics, capabilities, contact |
| `/projects` | Every Featured Case Study, then the Showcase Projects |
| `/projects/<slug>` | One Case Study |
| `/about` | How David works, and his toolbox |
| `/resume` | Summary, skills, the Experience timeline and a PDF download |
| `/contact` | Email, phone, LinkedIn and GitHub |

`/experience` redirects to `/resume#experience`. The full list is in [Routes](docs/reference/routes.md).

## Common tasks

- Add a Case Study: [the tutorial](docs/tutorials/add-your-first-case-study.md).
- Add a repo-linked project: [the Showcase Project guide](docs/how-to/add-a-showcase-project.md).
- Say whether you are looking for work: [Turn the Availability line on or off](docs/how-to/turn-availability-on-or-off.md).
- Change the résumé or the Experience timeline: [Update the résumé](docs/how-to/update-the-resume.md).
- Check the hero after a design change: [Run the hero guards](docs/how-to/run-the-hero-guards.md).
- Check every page at every width: [Run a UI audit](docs/how-to/run-a-ui-audit.md).

## Stack

- Next.js 16 (App Router, static generation) and TypeScript
- Tailwind CSS v4 with the site's own dark [design system](docs/explanation/design-system.md)
- Case Studies compile at build time with remark and rehype (GFM tables, Shiki highlighting). See [the content pipeline](docs/explanation/content-pipeline.md).
- Vitest for unit and route tests; headless Chrome for the hero guards
- Vercel Web Analytics

## Layout

```
content/
  projects/*.md        Case Studies (front-matter + Markdown body)
  experience.json      the Experience timeline
public/
  assets/<project>/    Covers and case-study images
  David-Mwandairo-Resume.pdf
src/
  app/                 routes
  components/          hero, cards, nav, footer, metrics
  lib/site.ts          identity, links, Availability line, Showcase Projects
  lib/projects.ts      Case Study loading and compilation
  lib/experience.ts    Experience timeline loading
scripts/               hero guards and their harness
tests/                 unit tests; tests/smoke/ holds the route tests
docs/
  tutorials/           learn by doing
  how-to/              one task each
  reference/           front-matter, routes, commands, design tokens
  explanation/         why the site is built this way
  adr/                 decision records
  ui-audit.md          the last UI audit and its open rows
GLOSSARY.md            the terms code and docs use
```

## Status

Live, and deployed from `main`. The last UI audit, its open rows and what was checked are in [docs/ui-audit.md](docs/ui-audit.md).

## Cost

Vercel's free Hobby tier hosts the site, so it costs nothing to run.

## Deployment

The Vercel project is `dmwandairo`. Every push to `main` deploys. To check the live site after a deploy, run the route tests against it:

```bash
SMOKE_BASE_URL=https://dmwandairo.vercel.app npm run test:smoke
```

## Issues

Issues live in this repo's GitHub Issues. Labels and the workflow are in [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

## Documentation

| You want to | Read |
|---|---|
| Learn how a Case Study goes from Markdown to page | [the Case Study tutorial](docs/tutorials/add-your-first-case-study.md) |
| Do one task | [docs/how-to/](docs/how-to/) |
| Look up a field, route, command or token | [docs/reference/](docs/reference/) |
| Understand a design choice | [docs/explanation/](docs/explanation/) and [docs/adr/](docs/adr/README.md) |
| Check a term | [GLOSSARY.md](GLOSSARY.md) |
