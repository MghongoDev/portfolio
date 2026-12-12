---
title: "MarketFeed Lakehouse"
tagline: "A production-grade medallion lakehouse that turns rate-limited market APIs into an auditable, tested analytics warehouse."
summary: "Medallion architecture over Alpha Vantage, FRED and Equibles data: write-once bronze on local disk, RustFS or R2, SCD Type 2 dimensions, and point-in-time-correct marts, orchestrated by Airflow and modeled in dbt."
date: "2026-09"
tags: [Python, Airflow, dbt, DuckDB, SCD Type 2, Great Expectations, Docker, Terraform, Cloudflare R2, Streamlit]
cover: /assets/marketfeed/medallion-carousel.png
repo: https://github.com/MghongoDev/marketfeed-lakehouse
featured: true
home: true
order: 1
---

## Context

Market analysis needs data that behaves badly. The lakehouse pulls daily OHLCV prices from Alpha Vantage, macroeconomic series from FRED, and insider filings, prices and splits from Equibles. All three APIs are rate-limited, and each has its own quirks. Alpha Vantage's compact mode returns the last 100 days on every call, quietly overlapping with previous pulls. FRED corrections can rewrite history after the fact. Equibles counts every request against a budget, including the ones that fail.

MarketFeed Lakehouse lands all three in a layered warehouse where downstream consumers get clean, typed, historically truthful marts: daily price summaries with rolling metrics, sector performance, macro-market correlations, and insider activity measured against price moves.

## Problem

A naive load script fails this problem in four ways:

- **Overlap duplication.** Every compact-mode call re-delivers the last 100 days. Load twice and `(ticker, trade_date)` rows multiply. Aggregates drift without any error anywhere.
- **Backfilled corrections.** APIs correct historical values later. If you transform on the way in, or overwrite the file you landed, there is no way to know what the API originally said, and no way to replay.
- **Retroactive lies.** A company's sector changes. Join today's classification onto last year's prices and every historical sector return is quietly wrong.
- **A metered budget.** Equibles charges for each request, even one that returns 404. A client that retries client errors, or a DAG that waits hours for the budget to reset, burns the allowance and blocks the rest of the pipeline.

## Approach & Architecture

The lakehouse follows the medallion pattern with one rule: **bronze is written once.**

![MarketFeed Lakehouse architecture: Alpha Vantage, FRED and Equibles land through Airflow-run ingestion into a write-once bronze object store on local files, RustFS or R2; dbt builds silver and gold in DuckDB, and a Parquet export feeds the Streamlit dashboard](/assets/marketfeed/architecture.svg)

- **Bronze** lands raw API responses as-is: string-typed, append-only, partitioned by *ingestion date*, not trade date. Every landing goes through one `put_if_absent` call, so a file is never overwritten, whether bronze lives on local disk, in RustFS under Docker Compose, or in a private Cloudflare R2 bucket. On S3-compatible stores the call is a conditional `PutObject`, and the server rejects a second write with HTTP 412. Rerunning a date window lands nothing new. A correction lands as a new file on a later ingestion date, and silver chooses which snapshot is current.
- **Silver** deduplicates via window functions, keeping the most recent ingestion per `(ticker, trade_date)`, then types and conforms. Slowly-changing dimensions use **dbt snapshots for SCD Type 2** rather than hand-rolled MERGE logic, so validity windows come out immutable and testable.
- **Gold** builds consumption marts. `daily_price_summary` adds 7d/30d moving averages and volatility. `sector_performance` uses **point-in-time-correct joins**, matching sector classification to each historical date through SCD2 validity windows. `macro_market_correlation` uses as-of joins. Three insider marts track weekly buys, sells and cluster buys, returns 1, 5 and 20 days after each filing day beside an equal-weight benchmark of the tracked tickers, and monthly insider activity with the latest known FRED reading.

The Equibles client stops when its request budget runs out. The Airflow task records the stop as a skip in a run log instead of failing, and the next day's 45-day lookback picks up what was missed. Only server errors are retried, because every client error is charged.

Airflow 3 orchestrates the runs, and dbt does the transformations. A Great Expectations freshness check fails the build when bronze is stale or missing. One `make up` starts the full stack in Docker Compose: Airflow, its Postgres metadata store, Redis, RustFS and the dashboard. Terraform declares the R2 bucket.

## Stack

- Python 3.11, Apache Airflow 3, dbt (snapshots, seeds, tests, docs), DuckDB
- Local Parquet, RustFS and Cloudflare R2 behind one write-once object store interface
- Great Expectations for freshness gates, sqlfluff for SQL lint
- Streamlit dashboard over Parquet exports, packaged as a Vercel container function
- Docker Compose, Terraform, GitHub Actions, pytest, Graphviz-generated architecture diagrams

## Results

- A lineage-documented warehouse, from bronze (5 raw tables) through silver (6 typed, deduplicated models, including an SCD2 dimension) to gold (6 marts), where every grain is explicit: one row per `(ticker, trade_date)`, one per `(series_id, observation_date)`, one per `(ticker, valid_from, valid_to)`.
- Correctness that holds under the APIs' worst behavior: overlapping compaction windows deduplicate cleanly, reruns land no duplicate files, and historical sector returns are point-in-time-correct by construction.
- Bronze that cannot be rewritten on any of its three stores, with a cost model that counts the R2 operations each write costs under conditional puts.
- Verification is mechanical. CI runs seven jobs on every push: ingestion tests, a DAG import check, `dbt build`, the freshness gate, SQL lint, Compose validation, and a smoke test against a real RustFS store.
- The medallion flow is explained record by record, with one AAPL row followed from raw JSON through silver typing to a gold aggregate.

## Links

- [Source repo: github.com/MghongoDev/marketfeed-lakehouse](https://github.com/MghongoDev/marketfeed-lakehouse)
