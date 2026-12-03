import os
import httpx
import re
from dotenv import load_dotenv
from ollama import chat
from app.schemas import JobScore, EmailDraft

load_dotenv()

CANDIDATE_PROFILE = """
Candidate: Dharvesh Ahamed (Fresher | MCA currently pursuing, BCA March 2025).
MCA Course Project: CargoSync (Python, FastAPI, Next.js, PostgreSQL, Supabase, Three.js).
Other Project: Intelligent Energy Control System (Python, Arduino UNO, Flutter, Wi-Fi 6).
Separate Internship: 6-month Intern at Nexus Technologies, Kozhikode (Sept 2024 – Mar 2025) — data management and technical documentation.
Skills: Python, FastAPI, REST APIs, Pydantic, React, Next.js, Tailwind CSS, PostgreSQL, Supabase, Generative AI / AI APIs.
Target Roles: Python, AI/ML, FastAPI, Backend, or Full-Stack fresher roles/internships.
Locations: Strongly prefer Kerala (Kochi, Kozhikode, Trivandrum) or Remote; also open to Bengaluru and Hyderabad.
Links: github.com/DharveshAhamed | linkedin.com/in/dharveshahamed | dharveshahamed.in
"""


def score_job(job: dict) -> JobScore:
    prompt = (
        "Score how well this job matches the candidate profile (0-100). "
        "Only set is_genuine_fresher=false if the role strictly requires 3+ years of full-time experience or is a senior/lead role. Roles asking for 0-2 years or 'preferred' experience are open to freshers.\n\n"
        f"{CANDIDATE_PROFILE}\n"
        f"Title: {job['title']}\nCompany: {job['company']}\n"
        f"Location: {job['location']}\nDescription:\n{job['description']}"
    )
    response = chat(
        model="qwen3:8b",
        messages=[{"role": "user", "content": prompt}],
        format=JobScore.model_json_schema(),
        options={"temperature": 0.1},
        think=False,
    )
    return JobScore.model_validate_json(response.message.content)


def find_hr_contact(company: str) -> tuple[str | None, str | None]:
    api_key = os.getenv("HUNTER_API_KEY")
    if not api_key:
        return None, None

    try:
        res = httpx.get(
            "https://api.hunter.io/v2/domain-search",
            params={"company": company, "limit": 5, "api_key": api_key},
            timeout=10.0,
        )
        res.raise_for_status()
        emails = res.json().get("data", {}).get("emails", [])
        if emails:
            return emails[0].get("value"), emails[0].get("first_name")
    except httpx.HTTPError:
        pass
    return None, None


def draft_email(job: dict, why_fit: str, hr_first_name: str | None) -> EmailDraft:
    recipient = hr_first_name or "Hiring Team"
    prompt = (
        "Write a concise, genuine cold application email (120-150 words). "
        "Highlight CargoSync as an MCA course project (NOT built during the Nexus Technologies internship). "
        "Keep the internship separate. End with Dharvesh's links.\n\n"
        f"Recipient First Name: {recipient}\n"
        f"Role: {job['title']}\nCompany: {job['company']}\nWhy Fit: {why_fit}\n"
        f"{CANDIDATE_PROFILE}"
    )
    response = chat(
        model="qwen3:8b",
        messages=[{"role": "user", "content": prompt}],
        format=EmailDraft.model_json_schema(),
        options={"temperature": 0.4},
        think=False,
    )
    return EmailDraft.model_validate_json(response.message.content)

def fetch_website_summary(website: str) -> str:
    url = website if website.startswith("http") else f"https://{website}"
    try:
        res = httpx.get(url, timeout=10.0, follow_redirects=True)
        res.raise_for_status()
        clean_text = re.sub(r"<[^>]+>", " ", res.text)
        clean_text = re.sub(r"\s+", " ", clean_text).strip()[:2000]
    except httpx.HTTPError:
        return "No website summary available."

    if not clean_text:
        return "No website summary available."

    response = chat(
        model="qwen3:8b",
        messages=[
            {
                "role": "user",
                "content": (
                    "Summarize what this Kerala startup builds in 2 short sentences "
                    "based ONLY on the text below:\n\n" + clean_text
                ),
            }
        ],
        options={"temperature": 0.1},
        think=False,
    )
    return response.message.content.strip()


def draft_startup_pitch(
    company: str,
    website_summary: str,
    target_role: str,
    hr_first_name: str | None,
) -> EmailDraft:
    recipient = hr_first_name or "Team"
    prompt = (
        "Write a concise, genuine proactive cold pitch email (120-150 words) to a Kerala startup. "
        "Mention what the startup builds naturally using the Company Summary. "
        "Highlight CargoSync as an MCA course project (NOT built during the Nexus Technologies internship). "
        "Keep the internship separate. End with Dharvesh's links.\n\n"
        f"Recipient First Name: {recipient}\n"
        f"Startup: {company}\n"
        f"Company Summary: {website_summary}\n"
        f"Role Interested In: {target_role}\n"
        f"{CANDIDATE_PROFILE}"
    )
    response = chat(
        model="qwen3:8b",
        messages=[{"role": "user", "content": prompt}],
        format=EmailDraft.model_json_schema(),
        options={"temperature": 0.4},
        think=False,
    )
    return EmailDraft.model_validate_json(response.message.content)
