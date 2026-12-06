import os
import httpx
from dotenv import load_dotenv

load_dotenv()

SENIOR_KEYWORDS = ("senior", "lead", "manager", "architect", "principal")


def fetch_adzuna_jobs(query: str = "python", location: str = "Kerala", days_old: int = 14) -> list[dict]:
    app_id = os.getenv("ADZUNA_APP_ID")
    app_key = os.getenv("ADZUNA_APP_KEY")

    if not app_id or not app_key:
        raise ValueError("Missing ADZUNA_APP_ID or ADZUNA_APP_KEY in .env")

    url = "https://api.adzuna.com/v1/api/jobs/in/search/1"
    params = {
        "app_id": app_id,
        "app_key": app_key,
        "what": query,
        "where": location,
        "results_per_page": 20,
        "max_days_old": days_old,
    }

    try:
        response = httpx.get(url, params=params, timeout=30.0)
        response.raise_for_status()
    except httpx.HTTPError:
        return []


    raw_jobs = response.json().get("results", [])

    cleaned_jobs = []
    for job in raw_jobs:
        title = job.get("title", "")
        if any(word in title.lower() for word in SENIOR_KEYWORDS):
            continue

        cleaned_jobs.append(
            {
                "job_id": str(job.get("id", "")),
                "title": title,
                "company": job.get("company", {}).get("display_name", "Unknown"),
                "location": job.get("location", {}).get("display_name", "Unknown"),
                "apply_url": job.get("redirect_url", ""),
                "description": job.get("description", ""),
            }
        )

    return cleaned_jobs

def fetch_serpapi_jobs(
    query: str = "python OR AI developer fresher OR intern",
    location: str = "Kerala, India",
) -> list[dict]:
    api_key = os.getenv("SERPAPI_KEY")
    if not api_key:
        return []

    params = {
        "engine": "google_jobs",
        "q": query,
        "location": location,
        "gl": "in",
        "hl": "en",
        "api_key": api_key,
    }

    try:
        response = httpx.get("https://serpapi.com/search.json", params=params, timeout=30.0)
        response.raise_for_status()
    except httpx.HTTPError:
        return []



    raw_jobs = response.json().get("jobs_results", [])

    cleaned_jobs = []
    for job in raw_jobs:
        title = job.get("title", "")
        if any(word in title.lower() for word in SENIOR_KEYWORDS):
            continue

        apply_options = job.get("apply_options") or []
        apply_url = apply_options[0].get("link", "") if apply_options else ""

        cleaned_jobs.append(
            {
                "job_id": str(job.get("job_id", "")),
                "title": title,
                "company": job.get("company_name", "Unknown"),
                "location": job.get("location", "Unknown"),
                "apply_url": apply_url,
                "description": job.get("description", ""),
            }
        )

    return cleaned_jobs
