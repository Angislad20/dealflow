from dataclasses import dataclass
from typing import Protocol

import httpx

from app.core.config import settings


@dataclass(frozen=True)
class LLMResult:
    content: str
    provider_name: str
    model_name: str


class LLMProvider(Protocol):
    async def complete(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        json_mode: bool = False,
    ) -> LLMResult: ...


class OpenAICompatibleProvider:
    def __init__(self, *, api_key: str, model: str, base_url: str, provider_name: str) -> None:
        self._api_key = api_key
        self._model = model
        self._base_url = base_url.rstrip("/")
        self._provider_name = provider_name

    async def complete(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        json_mode: bool = False,
    ) -> LLMResult:
        payload: dict[str, object] = {
            "model": self._model,
            "temperature": 0.2,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self._base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self._api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        content = str(data["choices"][0]["message"]["content"])
        return LLMResult(
            content=content,
            provider_name=self._provider_name,
            model_name=self._model,
        )


def get_live_llm_provider() -> LLMProvider | None:
    if not settings.llm_api_key.strip():
        return None
    return OpenAICompatibleProvider(
        api_key=settings.llm_api_key.strip(),
        model=settings.llm_model,
        base_url=settings.llm_base_url,
        provider_name=settings.llm_provider,
    )
