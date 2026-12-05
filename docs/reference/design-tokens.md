# Design tokens

All tokens live in `src/app/globals.css`. Colours and fonts are Tailwind theme tokens, so `text-accent`, `bg-ink-3` and `font-display` work in class names.

## Colour

| Token | Value | Use |
|---|---|---|
| `ink` | `#05080a` | page background |
| `ink-2` | `#090e12` | banded sections, diagram background |
| `ink-3` | `#0d1419` | cards, code, Cover ground |
| `paper` | `#e9f1ee` | headings and primary text |
| `muted` | `#8fa39e` | body text on cards, chips |
| `faint` | `#6b807c` | small labels, numbering |
| `line` | `rgba(151,199,187,0.10)` | borders, the 64px background grid |
| `line-strong` | `rgba(151,199,187,0.24)` | hover borders, table header rule |
| `accent` | `#c8f04b` | primary button, links, arrows, the one highlighted figure |
| `accent-soft` | `rgba(200,240,75,0.12)` | ghost button hover fill |

## Type

| Token | Value |
|---|---|
| `font-display` | Space Grotesk |
| `font-sans` | Inter |
| `font-mono` | JetBrains Mono |
| `text-hero-name` | `clamp(2.75rem, 14.5vw, 12.25rem)`, line height 0.92. Guarded by `check-hero-scale`; see [ADR 0001](../adr/0001-editorial-hero-type-scale.md). |

## Radius

| Token | Value |
|---|---|
| `--radius-sm` | 8px: inline code |
| `--radius-md` | 12px |
| `--radius-lg` | 16px: code blocks |
| `--radius-xl` | 20px |
| `--radius-full` | 9999px: buttons, chips |

Cards use Tailwind's `rounded-2xl` (16px).

## Motion

| Token | Use |
|---|---|
| `--spring-snappy` | entry animations and scroll reveals |
| `--spring-smooth` | defined; no current use |
| `--ease-snap` | hover and press transitions |

Under `prefers-reduced-motion: reduce`, reveals fade only, and the loops (cursor blink, scroll cue, pulse dot) stop.
