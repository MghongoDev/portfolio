# 0006. Which projects the site shows, and where

Date: 2026-12-06

Status: Accepted

## Context

The site's job is to win interviews for data and AI engineering roles. Five more repos were offered for it: Thusfar, Duebell, ai-usage-cost-reliability-monitor, ip-camera-viewer and ke-data-clean. Each extra project on the home page dilutes the ones already there, so every project needs a reason to be shown and a place to be shown.

## Decision

Three levels, each with its own place:

| Level | Where | Projects |
|---|---|---|
| Home Case Study | home page and `/projects` | MarketFeed Lakehouse, AI Usage, Cost and Reliability Monitor, Fineract Analytics Platform, SignalTel Churn Intelligence |
| Featured Case Study | `/projects` | Tembo Hotel Analysis |
| Showcase Project | `/projects`, linking to the repo | Duebell, Thusfar, Duewright |

- **The AI monitor** becomes a full Case Study on the home page. It is a data pipeline (collectors, Postgres, reconciliation, alert rules, Grafana) about AI platforms, so it speaks to both fields. Its 116 tests run in CI against a real Postgres.
- **Duebell** is a Showcase Project. It is an AI application (a model that only fills a form, a late-payment risk score, a live parsing test) rather than a data system.
- **Thusfar** is a Showcase Project. It shows agent design, but it depends on one chat platform, which makes it harder to judge from a repo alone.
- **ip-camera-viewer** and **ke-data-clean** are left out at the owner's request.
- **Tembo** leaves the home page. It is the smallest of the five Case Studies (285 rows, one dashboard) and the least about engineering.

A `home: true` front-matter flag marks a Home Case Study. `getHomeProjects()` in `src/lib/projects.ts` returns them in `order`.

## Consequences

- Moving a project on or off the home page is a one-line front-matter edit. See [the Case Study tutorial](../tutorials/add-your-first-case-study.md).
- The home grid shows four cards: the first at full width, two side by side, and the last at full width (the odd-count rule from commit `f2d338b`).
- The home metric "4 flagship builds" goes. "116 tests, AI cost monitor" takes its place.
- `tests/projects.test.ts` fixes the Featured and Home lists, so a change to either is deliberate.
