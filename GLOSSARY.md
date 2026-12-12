# Glossary

The personal site of David Mwandairo, a data engineer and data scientist. Its goal is to win interviews for data and AI engineering roles. Recruiters and hiring managers are the main audience; peers and freelance clients come second.

Code, content and docs use these terms. Use them as written.

## Content

**Case Study**:
A page for one project at `/projects/<slug>`, written from a Markdown file in `content/projects/`. It follows the skeleton Context, Problem, Approach & Architecture, Stack, Results, Links.
_Avoid_: project page, blog post

**Featured**:
A Case Study with `featured: true`. Featured Case Studies are listed on `/projects` in `order`.
_Avoid_: pinned, highlighted

**Home Case Study**:
A Featured Case Study that also has `home: true`. The home page shows these in `order`. There are four today. See [ADR 0006](docs/adr/0006-showcase-selection.md).
_Avoid_: Featured Project (an older name that meant this)

**Showcase Project**:
A project listed on `/projects` that links to its repo instead of a Case Study. Defined in `showcaseProjects` in `src/lib/site.ts`.
_Avoid_: craft project, side project

**Cover**:
The image at the top of a Case Study card and page, set by `cover` in front-matter. Covers are SVGs in the site palette; a raster cover is allowed only once it is checked dark. See [ADR 0007](docs/adr/0007-themed-svg-covers.md).

**Stack tile**:
What a card shows in place of a Cover when a Case Study has none: its first four tags joined by arrows.

**Availability line**:
The hero line "Open to data and AI engineering roles", shown while `site.openToRoles` is `true`.

**Experience timeline**:
The entries in `content/experience.json`, shown on `/resume` under `#experience`. See [ADR 0005](docs/adr/0005-merge-experience-into-resume.md).

## Design

**Design system**:
The dark system the site ships with: ink `#05080a`, paper `#e9f1ee`, accent `#c8f04b`, display font Space Grotesk, body font Inter, mono JetBrains Mono, and spring-eased entry motion. See [the design system](docs/explanation/design-system.md).

**Accent**:
The site's one highlight colour, `#c8f04b` (yellow-green). Used for the primary button, links, arrows and the Availability line's dot.

**Hero guard**:
A script that measures the rendered hero in headless Chrome and fails when it regresses. There are three: type scale, grain and chart. See [Run the hero guards](docs/how-to/run-the-hero-guards.md).

**Break-restore cycle**:
A run that takes a guard's baseline, breaks the thing it guards, checks the guard goes red, then restores. It proves a guard can fail.

**Break flag**:
A hero guard flag that forces the violation the guard looks for, such as `--force-overlap`. A Break-restore cycle uses it. It works inside the page and never edits the source.

**Control**:
A violation a hero guard forces on itself at each viewport, beside the real measurement. If the guard cannot see it, the guard exits 2 instead of passing.
