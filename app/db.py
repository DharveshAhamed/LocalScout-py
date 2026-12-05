import os
from dotenv import load_dotenv
import psycopg
from psycopg.rows import dict_row

load_dotenv()


def get_connection() -> psycopg.Connection:
    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        raise ValueError("DATABASE_URL is missing. Add your Supabase URI to .env.")
    return psycopg.connect(database_url, row_factory=dict_row)


def init_db() -> None:
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS jobs (
                job_id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                company TEXT NOT NULL,
                location TEXT NOT NULL,
                apply_url TEXT,
                description TEXT,
                status TEXT DEFAULT 'New',
                match_score INTEGER,
                why_fit TEXT,
                hr_contact TEXT
            )
            """
        )


def save_new_jobs(jobs: list[dict]) -> int:
    inserted = 0
    with get_connection() as conn:
        for job in jobs:
            cursor = conn.execute(
                """
                INSERT INTO jobs
                (job_id, title, company, location, apply_url, description, status)
                VALUES (%s, %s, %s, %s, %s, %s, 'New')
                ON CONFLICT (job_id) DO NOTHING
                """,
                (
                    job["job_id"],
                    job["title"],
                    job["company"],
                    job["location"],
                    job["apply_url"],
                    job["description"],
                ),
            )
            inserted += cursor.rowcount
    return inserted


def get_jobs_by_status(status: str = "New") -> list[dict]:
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM jobs WHERE status = %s", (status,)
        ).fetchall()


def update_job_score(job_id: str, match_score: int, why_fit: str, status: str) -> None:
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE jobs
            SET match_score = %s, why_fit = %s, status = %s
            WHERE job_id = %s
            """,
            (match_score, why_fit, status, job_id),
        )


def update_job_draft(job_id: str, hr_contact: str, status: str = "Drafted") -> None:
    with get_connection() as conn:
        conn.execute(
            "UPDATE jobs SET hr_contact = %s, status = %s WHERE job_id = %s",
            (hr_contact, status, job_id),
        )


def get_all_jobs() -> list[dict]:
    with get_connection() as conn:
        return conn.execute("SELECT * FROM jobs").fetchall()


def get_job_by_id(job_id: str) -> dict | None:
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM jobs WHERE job_id = %s", (job_id,)
        ).fetchone()
