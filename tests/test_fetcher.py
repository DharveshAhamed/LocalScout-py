from app.fetcher import fetch_adzuna_jobs

jobs = fetch_adzuna_jobs(query="python", days_old=14)
print(f"Found {len(jobs)} non-senior jobs:\n")

for job in jobs[:5]:
    print(f"- {job['title']} | {job['company']} | {job['location']}")
