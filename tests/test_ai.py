from ollama import chat
from app.schemas import JobScore

job_text = """
Title: Junior Python & AI Developer (0-1 years)
Company: Acme Cloud | Location: Kochi, Kerala
Skills: Python, FastAPI, PostgreSQL, REST APIs. Freshers and 2025/2026 graduates welcome.
"""

response = chat(
    model="qwen3:8b",
    messages=[
        {
            "role": "user",
            "content": (
                "Score this job (0-100) for Dharvesh Ahamed (MCA fresher, "
                "Python, FastAPI, Next.js, PostgreSQL, CargoSync project, "
                "preferring Kerala).\n\n" + job_text
            ),
        }
    ],
    format=JobScore.model_json_schema(),
    options={"temperature": 0.1},
    think=False,
)

result = JobScore.model_validate_json(response.message.content)
print(result.model_dump_json(indent=2))
