# Routes

`tests/smoke/routes.test.ts` checks every route below. Its `ROUTES` table lists what each must answer and the text it must contain; its `REDIRECTS` table lists retired routes.

| Route | Status | Source |
|---|---|---|
| `/` | 200 | `src/app/page.tsx` |
| `/projects` | 200 | `src/app/projects/page.tsx` |
| `/projects/<slug>` | 200 for each file in `content/projects/` | `src/app/projects/[slug]/page.tsx` |
| `/about` | 200 | `src/app/about/page.tsx` |
| `/resume` | 200 | `src/app/resume/page.tsx` |
| `/contact` | 200 | `src/app/contact/page.tsx` |
| `/experience` | 308 to `/resume#experience` | `next.config.ts` ([ADR 0005](../adr/0005-merge-experience-into-resume.md)) |
| any other path | 404 | `src/app/not-found.tsx` |

Generated at build time: `/icon` (`src/app/icon.tsx`) and `/opengraph-image` (`src/app/opengraph-image.tsx`).

## Menus

| Menu | Links |
|---|---|
| Primary, 1024 px and wider | Projects, About, Résumé, and the `Let's talk` button to `/contact` |
| Primary, below 1024 px | Projects, About, Résumé and Contact, behind the menu button |
| Footer | Projects, About, Résumé, Contact; GitHub, LinkedIn and email icons |
