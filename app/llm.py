import os
from typing import TypeVar

from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()

T = TypeVar("T", bound=BaseModel)


def get_provider() -> str:
    """Return the active LLM provider ('ollama' or 'groq')."""
    return os.getenv("LLM_PROVIDER", "ollama").strip().lower()


def _get_groq_client():
    """Initialize the Groq client only when Groq is selected."""
    from groq import Groq

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise ValueError(
            "GROQ_API_KEY is missing. Add it to .env before setting LLM_PROVIDER=groq."
        )
    return Groq(api_key=api_key)


def generate_text(
    user_prompt: str,
    system_prompt: str = "",
    temperature: float = 0.2,
) -> str:
    """Generate plain text (for emails, pitches, and website summaries)."""
    provider = get_provider()
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": user_prompt})

    if provider == "ollama":
        import ollama

        model = os.getenv("OLLAMA_MODEL", "qwen3:8b")
        response = ollama.chat(
            model=model,
            messages=messages,
            options={"temperature": temperature},
            think=False,
        )
        return response["message"]["content"].strip()

    if provider == "groq":
        client = _get_groq_client()
        model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
        )
        return (response.choices[0].message.content or "").strip()

    raise ValueError(f"Unsupported LLM_PROVIDER='{provider}'. Use 'ollama' or 'groq'.")


def generate_structured(
    user_prompt: str,
    schema_model: type[T],
    system_prompt: str = "",
    temperature: float = 0.2,
) -> T:
    """Generate JSON validated against any Pydantic model (like JobScore)."""
    provider = get_provider()
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": user_prompt})

    if provider == "ollama":
        import ollama

        model = os.getenv("OLLAMA_MODEL", "qwen3:8b")
        response = ollama.chat(
            model=model,
            messages=messages,
            format=schema_model.model_json_schema(),
            options={"temperature": temperature},
            think=False,
        )
        return schema_model.model_validate_json(response["message"]["content"])

    if provider == "groq":
        client = _get_groq_client()
        model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            response_format={
                "type": "json_schema",
                "json_schema": {
                    "name": schema_model.__name__,
                    "schema": schema_model.model_json_schema(),
                },
            },
        )
        raw_json = response.choices[0].message.content or "{}"
        return schema_model.model_validate_json(raw_json)

    raise ValueError(f"Unsupported LLM_PROVIDER='{provider}'. Use 'ollama' or 'groq'.")
