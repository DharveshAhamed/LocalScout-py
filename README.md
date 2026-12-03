# LocalScout (`localscout-py`)

A local-first AI job discovery, scoring, and startup outreach backend built with **FastAPI**, **SQLite**, **Pydantic**, and **Ollama (`qwen3:8b`)**.

## Overview
**LocalScout** automates early-career job hunting without relying on paid cloud LLM APIs. It pulls entry-level listings from multiple job APIs, deduplicates them in a local SQLite database, evaluates profile fit using `qwen3:8b` with strict Pydantic JSON schemas, enriches HR contacts via Hunter.io, and drafts tailored outreach emails—including proactive cold pitches for Kerala startups.

## Key Features
- **Multi-Source Job Discovery (`POST /scan`):** Fetches and filters out senior roles from **Adzuna** and **SerpApi Google Jobs**.
- **SQLite Deduplication (`GET /jobs`):** Uses `job_id` primary keys with `INSERT OR IGNORE` so previously processed listings are never overwritten or duplicated.
- **Structured Local LLM Scoring (`POST /process-new`, `POST /jobs/{job_id}/draft`):** Uses **Ollama (`qwen3:8b`)** with `think=False` and `Pydantic.model_json_schema()` to enforce validated `JobScore` and `EmailDraft` JSON outputs.
- **HR Contact Enrichment:** Queries **Hunter.io** Domain Search to locate company emails with graceful fallback when none are listed publicly.
- **Kerala Startup Cold Outreach (`POST /outreach-startup`):** Fetches and summarizes a startup's homepage, looks up contacts, and drafts a tailored cold pitch.

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn
- **Local LLM & Validation:** Ollama (`qwen3:8b`), Pydantic
- **HTTP & Data:** HTTPX, SQLite (`sqlite3`), python-dotenv
- **External APIs:** Adzuna API, SerpApi (Google Jobs), Hunter.io API

## Project Structure
```text
localscout-py/
├── app/
│   ├── __init__.py
│   ├── main.py        # FastAPI endpoints & Swagger docs
│   ├── fetcher.py     # Adzuna & SerpApi job fetchers + senior role filter
│   ├── db.py          # SQLite schema, deduplication & update helpers
│   ├── agent.py       # qwen3:8b scoring, website research, Hunter.io & email drafting
│   └── schemas.py     # Pydantic models (JobScore, EmailDraft, StartupPitchRequest)
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
