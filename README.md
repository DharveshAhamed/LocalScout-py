# LocalScout v2 — Full-Stack AI Job & Startup Outreach Engine

LocalScout is a full-stack AI job discovery, fresher-fit scoring, and cold-outreach platform built with **FastAPI**, **Next.js (TypeScript + Tailwind CSS)**, **Supabase PostgreSQL**, **Pydantic**, and a hybrid **Ollama (`qwen3:8b`) ↔ Groq (`openai/gpt-oss-20b`)** LLM switch.

- **Live Web App (Vercel):** https://localscout-py-app.vercel.app
- **Live API Docs (Render Swagger UI):** https://localscout-api.onrender.com/docs
- **GitHub Repository:** https://github.com/DharveshAhamed/LocalScout-py

---

## Why I Built This
Hunting for entry-level Python and AI roles manually means filtering out hidden senior listings, tracking duplicates across job boards, and rewriting cold emails for every startup. LocalScout automates the entire pipeline—from multi-source discovery and deduplication to AI fit scoring and personalized outreach drafts.

---

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn, HTTPX, Pydantic v2
- **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Database:** Supabase PostgreSQL (`psycopg` v3)
- **AI / LLMs:** Hybrid provider switch (`app/llm.py`) supporting local **Ollama (`qwen3:8b`)** and cloud **Groq (`openai/gpt-oss-20b`)** with structured JSON schema outputs
- **External APIs:** Adzuna Jobs API, SerpApi (Google Jobs), Hunter.io (HR contact lookup)
- **Testing & CI:** `pytest` unit tests + GitHub Actions (`.github/workflows/test.yml`)
- **Deployment:** Render (FastAPI) + Vercel (Next.js)

---

## Key Features
- **Multi-Source Job Discovery (`POST /scan`):** Pulls openings from Adzuna and SerpApi Google Jobs, automatically filtering out senior/lead/manager/architect titles.
- **Cloud PostgreSQL Deduplication (`app/db.py`):** Persists jobs in Supabase PostgreSQL using `job_id` primary keys and `ON CONFLICT (job_id) DO NOTHING` so duplicate listings are never reprocessed.
- **Hybrid LLM Switch (`app/llm.py`):** Switch seamlessly between local `ollama` (`qwen3:8b`) and cloud `groq` (`openai/gpt-oss-20b`) by changing one environment variable (`LLM_PROVIDER`).
- **Profile Fit Scoring & Email Drafting (`POST /jobs/{job_id}/draft`, `POST /process-new`):** Scores each role (`0–100`) against candidate skills, detects hidden 3+ year experience requirements, looks up HR contacts via Hunter.io, and drafts tailored outreach emails.
- **Kerala Startup Cold Pitching (`POST /outreach-startup`):** Scrapes and summarizes a startup's homepage, looks up HR contacts, and drafts a personalized cold pitch.
- **Interactive Dashboard (`frontend/app/page.tsx`):** Filter jobs by status (`All`, `New`, `Drafted`, `Skipped`), trigger live scans, inspect match scores and fit reasons, copy generated email drafts in a modal, and pitch startups.

---

## Project Structure
```text
localscout-py/
├── app/
│   ├── agent.py        # AI scoring, website summarization & email drafting
│   ├── db.py           # Supabase PostgreSQL connection & CRUD helpers
│   ├── fetcher.py      # Adzuna & SerpApi job fetchers + senior-role filter
│   ├── llm.py          # Ollama <-> Groq provider switch (text & structured JSON)
│   ├── main.py         # FastAPI app, CORS config & REST endpoints
│   └── schemas.py      # Pydantic models (JobScore, EmailDraft, StartupPitchRequest)
├── frontend/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx    # Next.js + Tailwind dashboard UI
│   └── package.json
├── tests/
│   └── test_unit.py    # Offline pytest suite (schemas, senior filter, LLM guard)
├── .github/
│   └── workflows/
│       └── test.yml    # GitHub Actions CI running pytest on push & PR
├── .env.example
└── requirements.txt
