# 0005. Merge the experience page into the résumé

Date: 2026-12-06

Status: Accepted

## Context

`/experience` and `/resume` both rendered every entry in `content/experience.json`. The primary menu and the footer linked to both. A recruiter who opened both read the same timeline twice, and the menu spent a slot on it.

The UI audit of 2026-12-05 listed this as an open row (`docs/ui-audit.md`).

## Decision

Keep the Experience timeline on `/resume` only, under the anchor `#experience`.

- Delete `src/app/experience/page.tsx`.
- `/experience` answers a permanent redirect (308) to `/resume#experience`, set in `next.config.ts`.
- Remove Experience from the primary menu and the footer.
- Move the entry validation the old page had into `src/lib/experience.ts`, so the résumé fails the build on a malformed entry.

## Alternatives considered

- **Keep both pages.** Rejected: two copies of one list, and a menu slot that leads nowhere new.
- **Keep `/experience` and drop the résumé's section.** Rejected: the résumé is the page recruiters print and download. It has to stand on its own.
- **Delete `/experience` with no redirect.** Rejected: old links and search results would hit the 404 page.

## Consequences

- The menu has four items: Projects, About, Résumé and the Contact button.
- `tests/smoke/routes.test.ts` checks the 308 and its `Location` header.
- The résumé heading anchor sits below the sticky header (`scroll-mt-24`).
