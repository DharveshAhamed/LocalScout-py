from app.db import get_jobs_by_status, update_job_score, update_job_draft
from app.agent import score_job, find_hr_contact, draft_email

new_jobs = get_jobs_by_status("New")[:5]

for job in new_jobs:
    score = score_job(job)
    status = "Shortlisted" if (score.match_score >= 60 and score.is_genuine_fresher) else "Skipped"
    update_job_score(job["job_id"], score.match_score, score.why_fit, status)
    print(f"[{status}] {job['title']} @ {job['company']} ({score.match_score}/100)")
    print(f" Reason: {score.why_fit}\n")

    if status == "Shortlisted":
        email, first_name = find_hr_contact(job["company"])
        draft = draft_email(job, score.why_fit, first_name)
        update_job_draft(job["job_id"], email or "Not found - use apply_url")
        print(f"  HR: {email or 'Not found'} | Subject: {draft.subject}\n")
