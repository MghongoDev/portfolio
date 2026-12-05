# Case Study front-matter

Every file in `content/projects/` starts with YAML front-matter. `getProjectMeta()` in `src/lib/projects.ts` reads it, and `tests/projects.test.ts` checks it.

| Field | Required | Type | Used for |
|---|---|---|---|
| `title` | yes | string | page heading, card title, browser tab |
| `tagline` | yes | string | Cover alt text |
| `summary` | yes | string | card text, `/projects` row, meta description |
| `date` | yes | `"YYYY-MM"` | page date, `/projects` year |
| `tags` | yes, at least one | list of strings | chips; the first four make the Stack tile |
| `repo` | yes | `https://github.com/...` | "Source repo" button |
| `cover` | no | path under `public/` | card and page Cover. See [ADR 0007](../adr/0007-themed-svg-covers.md). |
| `demo` | no | URL | "Live demo" button |
| `featured` | no | boolean | lists the Case Study on `/projects` |
| `home` | no | boolean | also shows it on the home page; needs `featured` |
| `order` | no | number, default 99 | sort order on `/projects` and the home page |

A missing required field stops the build with `Project "<slug>" is missing required front-matter field: <field>`. The tests fail on a `date` in another format, an empty `tags` list, or a `repo` outside GitHub.

## Body

The body is Markdown with GFM tables. It uses six `##` sections in this order: Context, Problem, Approach & Architecture, Stack, Results, Links. The tests check for Context and Results.

- Tables scroll sideways inside the article on narrow screens. Each table is labelled with the nearest heading above it.
- Raw HTML is allowed. `<div class="diagram">` draws a monospace diagram; wrap a part in `<span class="ok">` to colour it with the Accent.
- Fenced code blocks get Shiki highlighting with the `vesper` theme.
