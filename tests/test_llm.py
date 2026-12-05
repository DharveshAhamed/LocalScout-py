from pydantic import BaseModel
from app.llm import generate_structured, generate_text, get_provider


class PingCheck(BaseModel):
    reply: str
    provider_ready: bool


print("Active provider:", get_provider())

# Test 1: Plain text
text = generate_text("Say hello in one short sentence.")
print("Text output:", text)

# Test 2: Structured Pydantic output
structured = generate_structured(
    user_prompt="Confirm you are ready to score Python fresher jobs.",
    schema_model=PingCheck,
    system_prompt="Return a short confirmation matching the JSON schema.",
)
print("Structured output:", structured.model_dump())
