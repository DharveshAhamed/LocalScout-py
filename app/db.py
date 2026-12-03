import sqlite3

DB_PATH = "localscout.db"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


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
                INSERT OR IGNORE INTO jobs
                (job_id, title, company, location, apply_url, description, status)
                VALUES (?, ?, ?, ?, ?, ?, 'New')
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
        rows = conn.execute(
            "SELECT * FROM jobs WHERE status = ?", (status,)
        ).fetchall()
        return [dict(row) for row in rows]

def update_job_score(job_id: str, match_score: int, why_fit: str, status: str) -> None:
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE jobs
            SET match_score = ?, why_fit = ?, status = ?
            WHERE job_id = ?
            """,
            (match_score, why_fit, status, job_id),
        )


def update_job_draft(job_id: str, hr_contact: str, status: str = "Drafted") -> None:
    with get_connection() as conn:
        conn.execute(
            "UPDATE jobs SET hr_contact = ?, status = ? WHERE job_id = ?",
            (hr_contact, status, job_id),
        )

def get_all_jobs() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM jobs").fetchall()
        return [dict(row) for row in rows]


def get_job_by_id(job_id: str) -> dict | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE job_id = ?", (job_id,)).fetchone()
        return dict(row) if row else None
