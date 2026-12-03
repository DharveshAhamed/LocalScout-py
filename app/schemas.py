from pydantic import BaseModel, Field


class JobScore(BaseModel):
    match_score: int = Field(ge=0, le=100)
    is_genuine_fresher: bool
    why_fit: str

class EmailDraft(BaseModel):
    subject: str
    body: str

class StartupPitchRequest(BaseModel):
    company: str
    website: str
    target_role: str = "Python / AI Developer Intern or Junior Developer"
