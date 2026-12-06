import pytest
from pydantic import ValidationError

from app.fetcher import fetch_adzuna_jobs
from app.llm import generate_text, get_provider
from app.schemas import JobScore, StartupPitchRequest


def test_job_score_valid():
    score = JobScore(
        match_score=60,
        is_genuine_fresher=True,
        why_fit="Strong Python and FastAPI overlap.",
    )
    assert score.match_score == 60
    assert score.is_genuine_fresher is True


def test_job_score_rejects_out_of_range():
    with pytest.raises(ValidationError):
        JobScore(
            match_score=120,
            is_genuine_fresher=True,
            why_fit="Invalid score above 100.",
        )


def test_startup_pitch_request_default_role():
    req = StartupPitchRequest(company="TestStartup", website="https://test.in")
    assert req.target_role == "Python / AI Developer Intern or Junior Developer"


def test_fetch_adzuna_filters_senior_roles(monkeypatch):
    monkeypatch.setenv("ADZUNA_APP_ID", "dummy_id")
    monkeypatch.setenv("ADZUNA_APP_KEY", "dummy_key")

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "results": [
                    {
                        "id": "1",
                        "title": "Senior Python Developer",
                        "company": {"display_name": "BigCo"},
                        "location": {"display_name": "Kochi"},
                        "redirect_url": "https://example.com/1",
                        "description": "5+ years",
                    },
                    {
                        "id": "2",
                        "title": "Junior Python Developer",
                        "company": {"display_name": "StartupCo"},
                        "location": {"display_name": "Kochi"},
                        "redirect_url": "https://example.com/2",
                        "description": "FastAPI fresher",
                    },
                ]
            }

    monkeypatch.setattr("app.fetcher.httpx.get", lambda *args, **kwargs: FakeResponse())

    jobs = fetch_adzuna_jobs(query="python", location="Kerala")
    assert len(jobs) == 1
    assert jobs[0]["title"] == "Junior Python Developer"


def test_llm_rejects_unsupported_provider(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "invalid_provider")
    assert get_provider() == "invalid_provider"
    with pytest.raises(ValueError, match="Unsupported LLM_PROVIDER"):
        generate_text("Hello")
