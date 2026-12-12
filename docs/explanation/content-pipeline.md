# The content pipeline

Every page is built ahead of time. Case Studies are Markdown files in the repo, compiled to HTML during `npm run build`. There is no CMS and no database: the site has one author, and a pull request is a good enough editor and review tool.

## From Markdown to page

`src/lib/projects.ts` does the work in two steps.

1. **Read.** `gray-matter` splits each file into front-matter and body. `getProjectMeta()` checks the required fields and fails the build on a missing one, so a broken Case Study never reaches the site.
2. **Compile.** A unified pipeline turns the body into HTML:
   - `remark-parse` and `remark-gfm` read Markdown with tables;
   - `remark-rehype` converts it to HTML, keeping raw HTML such as diagrams;
   - a local step wraps every table in a labelled region that scrolls sideways on its own, so a wide table cannot widen the page on a phone;
   - `@shikijs/rehype` highlights code with the `vesper` theme;
   - `rehype-stringify` writes the HTML.

Compiled HTML is cached per slug for the life of the build process.

## Which pages a Case Study appears on

Front-matter decides. `featured` lists it on `/projects`; `home` adds it to the home page; `order` sorts both. `getFeaturedProjects()` and `getHomeProjects()` return the lists, and `tests/projects.test.ts` fixes both, so moving a project is a visible change in review. [ADR 0006](../adr/0006-showcase-selection.md) records the current choice.

Showcase Projects skip the pipeline. They are entries in `src/lib/site.ts` that link to their repos.

## The Experience timeline

`content/experience.json` holds the timeline. `getExperience()` in `src/lib/experience.ts` reads it and fails the build on an entry with a missing field. Only `/resume` shows it ([ADR 0005](../adr/0005-merge-experience-into-resume.md)).

## What the tests guard

| Test | Guards |
|---|---|
| `tests/projects.test.ts` | front-matter fields, each body's sections and a marker phrase, the Featured and Home lists, Cover format, table wrapping |
| `tests/smoke/routes.test.ts` | each route's status and key text, and the `/experience` redirect |
| `tests/hero-harness.test.ts` | the hero guard harness itself |
| `tests/hero-chart-guard.test.ts` | the chart guard's flags and the verdict it reaches from its measurements and controls |
| `tests/break-restore-cycle.test.ts` | the verdict a Break-restore cycle reaches from its three exit codes |
