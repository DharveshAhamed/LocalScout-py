# LocalScout (FastAPI + Ollama)

Local-first AI job discovery, scoring, and startup outreach backend powered by **FastAPI**, **SQLite**, and local **Ollama (`qwen3:8b`)** with **Pydantic** structured outputs.

## Features
- **Multi-Source Job Discovery (`/scan`):** Fetches and filters entry-level roles from Adzuna and SerpApi Google Jobs.
- **SQLite Deduplication (`/jobs`):** Stores listings with `job_id` primary keys to prevent duplicate processing.
- **Local LLM Scoring & Drafting (`/process-new`, `/jobs/{job_id}/draft`):** Scores profile fit (`0–100`) and drafts tailored outreach emails using `qwen3:8b` + Pydantic JSON schemas, paired with Hunter.io HR lookup.
- **Kerala Startup Outreach (`/outreach-startup`):** Researches startup homepages and drafts proactive cold pitches.

## Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # add your API keys
ollama pull qwen3:8b
uvicorn app.main:app --reload
