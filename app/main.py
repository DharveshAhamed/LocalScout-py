import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.db import (
    init_db,
    save_new_jobs,
    get_all_jobs,
    get_jobs_by_status,
    get_job_by_id,
    update_job_score,
    update_job_draft,
)
from app.fetcher import fetch_adzuna_jobs, fetch_serpapi_jobs
from app.schemas import StartupPitchRequest
from app.agent import (
    score_job,
    find_hr_contact,
    draft_email,
    fetch_website_summary,
    draft_startup_pitch,
)


app = FastAPI(title="LocalScout API", version="1.0.0")
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").strip()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://127.0.0.1:3000"],
    allow_origin_regex=r"https://localscout-py.*\.vercel\.app",

    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


@app.get("/")
def health_check():
    return {"status": "LocalScout API is running"}


@app.post("/scan")
def scan_jobs(query: str = "python", location: str = "Kerala", days_old: int = 14):
    adzuna_jobs = fetch_adzuna_jobs(query=query, location=location, days_old=days_old)
    serpapi_jobs = fetch_serpapi_jobs(
        query=f"{query} fresher OR intern OR junior OR trainee",
        location=f"{location}, India",
    )
    all_jobs = adzuna_jobs + serpapi_jobs
    added = save_new_jobs(all_jobs)
    return {
        "adzuna_fetched": len(adzuna_jobs),
        "serpapi_fetched": len(serpapi_jobs),
        "new_saved": added,
    }




@app.get("/jobs")
def list_jobs(status: str | None = None):
    if status:
        return get_jobs_by_status(status)
    return get_all_jobs()


@app.post("/jobs/{job_id}/draft")
def score_and_draft_job(job_id: str):
    job = get_job_by_id(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    score = score_job(job)
    status = "Shortlisted" if (score.match_score >= 60 and score.is_genuine_fresher) else "Skipped"
    update_job_score(job_id, score.match_score, score.why_fit, status)

    if status == "Skipped":
        return {"job_id": job_id, "status": status, "score": score}

    hr_email, hr_first_name = find_hr_contact(job["company"])
    draft = draft_email(job, score.why_fit, hr_first_name)
    update_job_draft(job_id, hr_email or "Not found - use apply_url")

    return {
        "job_id": job_id,
        "status": "Drafted",
        "score": score,
        "hr_email": hr_email,
        "draft": draft,
    }


@app.post("/process-new")
def process_all_new_jobs(limit: int = 5):
    new_jobs = get_jobs_by_status("New")[:limit]
    results = []

    for job in new_jobs:
        score = score_job(job)
        status = "Shortlisted" if (score.match_score >= 60 and score.is_genuine_fresher) else "Skipped"
        update_job_score(job["job_id"], score.match_score, score.why_fit, status)

        if status == "Shortlisted":
            hr_email, hr_first_name = find_hr_contact(job["company"])
            draft = draft_email(job, score.why_fit, hr_first_name)
            update_job_draft(job["job_id"], hr_email or "Not found - use apply_url")
            results.append({"job_id": job["job_id"], "status": "Drafted", "score": score.match_score, "subject": draft.subject})
        else:
            results.append({"job_id": job["job_id"], "status": "Skipped", "score": score.match_score})

    return {"processed": len(results), "results": results}

@app.post("/outreach-startup")
def outreach_kerala_startup(payload: StartupPitchRequest):
    summary = fetch_website_summary(payload.website)
    hr_email, hr_first_name = find_hr_contact(payload.company)
    draft = draft_startup_pitch(
        company=payload.company,
        website_summary=summary,
        target_role=payload.target_role,
        hr_first_name=hr_first_name,
    )
    return {
        "company": payload.company,
        "website_summary": summary,
        "hr_email": hr_email or "Not found — check website contact page",
        "draft": draft,
    }
