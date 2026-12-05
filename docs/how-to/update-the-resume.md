# Update the résumé

The résumé page has three parts, and each lives in a different place.

| Part | Where |
|---|---|
| Summary and skills | `summary` and `skills` in `src/app/resume/page.tsx` |
| Experience timeline | `content/experience.json` |
| PDF download | `public/David-Mwandairo-Resume.pdf` |

## Add or change an Experience entry

Each entry in `content/experience.json` needs `period`, `role`, `org` and `summary` as non-empty strings, and `tags` as a list (it can be empty). Entries show in file order, so put the newest first.

```json
{
  "period": "2026 – present",
  "role": "Data Engineer",
  "org": "Company name",
  "summary": "What you built and one number that proves it.",
  "tags": ["Python", "dbt"]
}
```

Run `npm run build`. A missing or empty field stops the build with `Experience entry missing required field "<name>"`.

## Replace the PDF

Overwrite `public/David-Mwandairo-Resume.pdf` with a file of the same name. The download button links to that path, so nothing else changes.

## Link to the timeline

Link to `/resume#experience`. The old `/experience` URL still works: it redirects there ([ADR 0005](../adr/0005-merge-experience-into-resume.md)).
