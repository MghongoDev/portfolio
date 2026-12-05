# Add a Showcase Project

A Showcase Project is a row on `/projects` that links straight to its repo. Use one for work worth showing that does not need a full Case Study. To write a Case Study instead, follow [the tutorial](../tutorials/add-your-first-case-study.md).

1. Open `src/lib/site.ts` and add an entry to `showcaseProjects`:

   ```ts
   {
     slug: "my-project",
     title: "My Project",
     summary: "What it does and one number that proves it, in two sentences.",
     tags: ["Python", "FastAPI"],
     repo: "https://github.com/MghongoDev/my-project",
     year: "2026",
   },
   ```

   The list's order is the order on the page. `/projects` shows the first five tags.

2. Add a row to `tests/smoke/routes.test.ts` so the route tests check the project is listed:

   ```ts
   { path: "/projects", status: 200, contains: "My Project" },
   ```

3. Check it:

   ```bash
   npm run test:routes
   ```

## If something goes wrong

- **TypeScript error on the new entry**: a field is missing. Every field in `ShowcaseProject` is required.
- **The route test fails on "My Project"**: the build is stale. `npm run test:routes` rebuilds; `npm run test:smoke` does not.

To remove a Showcase Project, delete its entry and its route-test row.
