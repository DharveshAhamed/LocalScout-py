from app.db import init_db, save_new_jobs, get_jobs_by_status
from app.fetcher import fetch_adzuna_jobs

init_db()
jobs = fetch_adzuna_jobs(query="python", days_old=14)
added = save_new_jobs(jobs)

print(f"Fetched {len(jobs)} jobs | Saved {added} new jobs.")
new_jobs = get_jobs_by_status("New")
print(f"Total 'New' jobs waiting in database: {len(new_jobs)}")
