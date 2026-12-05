# Add your first Case Study

In this tutorial you add a Case Study, see it on `/projects`, put it on the home page, and take it off again. It takes about fifteen minutes. You finish with the site as it started.

You need the repo cloned and `npm install` run. Read the [Glossary](../../GLOSSARY.md) entries for Case Study, Featured and Home Case Study first.

## 1. Start the dev server

```bash
npm run dev
```

Open http://localhost:3000/projects. Note the list: five Case Studies, then three Showcase Projects.

## 2. Write the file

Create `content/projects/tutorial-pipeline.md`:

```markdown
---
title: "Tutorial Pipeline"
tagline: "A practice Case Study that walks one CSV into a tested table."
summary: "One CSV, one dbt model, one test. Written to learn the site's content pipeline."
date: "2026-12"
tags: [Python, dbt, DuckDB]
repo: https://github.com/MghongoDev/Duewright
featured: true
order: 6
---

## Context

A practice project.

## Problem

None yet.

## Approach & Architecture

Read a CSV, model it, test it.

## Stack

- Python, dbt, DuckDB

## Results

- One table with one passing test.

## Links

- [Source repo](https://github.com/MghongoDev/Duewright)
```

The `repo` points at an existing project only so the front-matter test passes. A real Case Study links its own repo.

## 3. See it

Reload `/projects`. Tutorial Pipeline is the sixth row, because its `order` is 6. Open it: the page has a Stack tile instead of a Cover, because the front-matter has no `cover`.

## 4. Run the tests

```bash
npm test
```

Two tests fail, and both are telling you something:

- **"exposes exactly the featured case studies in display order"** fails because `tests/projects.test.ts` fixes the Featured list. Adding a Featured Case Study is a deliberate change, so the test makes you say so.
- **"compiles to article HTML with template sections"** fails because `MARKERS` in the same file has no entry for the new slug.

In a real Case Study you would add the slug to `EXPECTED_FEATURED` and a distinctive phrase from the body to `MARKERS`. Do that now: add `"tutorial-pipeline"` at the end of `EXPECTED_FEATURED`, and `"tutorial-pipeline": "Read a CSV"` to `MARKERS`. Run `npm test` again; it passes.

## 5. Put it on the home page

Add one line to the front-matter:

```yaml
home: true
```

Reload http://localhost:3000. The project grid now has five cards. The first spans the row, the next four sit two by two. `npm test` fails again: the Home list is also fixed in the test, and the site shows four Home Case Studies by design ([ADR 0006](../adr/0006-showcase-selection.md)).

## 6. Clean up

```bash
rm content/projects/tutorial-pipeline.md
git checkout tests/projects.test.ts
npm test
```

The tests pass and the site is as it started.

## What you learned

- A Case Study is one Markdown file. Front-matter decides where it appears; the body follows the six-section skeleton.
- `featured` lists it on `/projects`; `home` adds it to the home page; `order` sorts both.
- The tests fix both lists, so a change to either is visible in review.

Next: draw it a Cover ([ADR 0007](../adr/0007-themed-svg-covers.md)), and look up every field in [Front-matter](../reference/front-matter.md).
