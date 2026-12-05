---
title: "AI Usage, Cost and Reliability Monitor"
tagline: "A self-hosted monitor that pulls usage and spend from the Anthropic and OpenAI admin APIs, probes each provider, and alerts when cost or reliability drifts."
summary: "Usage, cost and key inventory from two AI providers land in Postgres every 15 minutes. Canary probes measure uptime and latency, per-key cost is estimated and reconciled against the bill, and alert rules post to Slack or the console. 116 tests; runs for $0 a month."
date: "2026-11"
tags: [Python, PostgreSQL, Grafana, GitHub Actions, FastAPI, Alembic]
cover: /assets/ai-monitor/cover.svg
repo: https://github.com/MghongoDev/ai-usage-cost-reliability-monitor
featured: true
home: true
order: 2
---

## Context

A company that uses Anthropic and OpenAI pays per token, across many API keys owned by many teams. The provider dashboards show the bill. They do not say which key ran it up, whether a provider is slow right now, or whether a key nobody owns woke up last night.

This monitor answers those questions from data the company already has access to: the providers' admin APIs, plus probes it runs itself.

## Problem

- Cost arrives per day and per workspace, but teams own keys. Someone has to attribute spend to the key level and check that the estimate matches the bill.
- Usage reports and cost reports come in different shapes from each provider: Unix-second timestamps on one side, page tokens and bucket widths on the other.
- An outage or a runaway loop costs money by the hour. A daily report finds it too late.
- Admin keys are sensitive. The system has to run and be tested without them.

## Approach & Architecture

<div class="diagram">Anthropic admin API ─┐
                     ├─► collect ─► Postgres ─► rules ─► alerts (Slack)
OpenAI admin API ────┘                │
canary probes ─────────► probe ───────┘──► Grafana
<span class="ok">GitHub Actions cron, every 15 minutes</span></div>

- **Collectors** pull usage, cost and key inventory from both providers. They retry on 429 and 5xx responses and honour `Retry-After`.
- **Canary probes** send a five-token request to each provider and record availability and latency.
- **Storage** is ten Postgres tables, from `raw_payload` to `usage_fact`, `cost_fact` and `alert_event`, managed by Alembic migrations.
- **Cost attribution** multiplies tokens by a price table across four token classes: uncached input, cached input, cache creation and output. A model with no price returns no estimate instead of zero, so a missing price shows up as a gap rather than a cheap day. A reconciliation query joins the estimate against billed cost per provider, scope and day and reports the error as a percentage.
- **Alert rules** include a usage anomaly check (a robust z-score of 3.5 or more against the same hour of the week over four weeks), new and dormant keys, key ownership, SLO burn and budget projection. Each alert links to a runbook.
- **A bundled simulator** imitates both providers' admin endpoints, down to page tokens, bucket-width limits, empty buckets and null dimensions. The system runs end to end from a fresh clone without a single vendor key.

## Stack

- Python 3.12, httpx, tenacity, SQLAlchemy 2, psycopg 3, Alembic, pydantic, Typer, FastAPI
- PostgreSQL 18, Grafana on Render, healthchecks.io as a dead man's switch
- GitHub Actions for the 15-minute cycle, CI and a nightly backup job
- ruff and mypy in strict mode; uv for dependencies

## Results

- 116 tests across 21 files run in CI against a real Postgres, alongside lint, strict type checks and a Trivy scan.
- The scheduled cycle runs migrate, collect, probe and rules every 15 minutes, and pings a dead man's switch on success and on failure.
- The deployed instance runs on free tiers: about $0 a month.
- Decision records explain the hosting choice: GitHub Actions supplies the compute that Render's free tier lacks.

## Limitations

- The data is synthetic. The scheduled cycle runs against the simulator and a fresh database, so it keeps no history between runs.
- The scheduled run evaluates four of the six alert rules. SLO burn and budget projection exist in code but do not run on the schedule yet.
- The price table is my own research and needs checking against current provider pricing before anyone relies on the dollar figures.

## Links

- [Source repo: github.com/MghongoDev/ai-usage-cost-reliability-monitor](https://github.com/MghongoDev/ai-usage-cost-reliability-monitor)
