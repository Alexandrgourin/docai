from collections.abc import AsyncGenerator

import litellm
from litellm import acompletion

from app.core.config import settings
from app.core.exceptions import LLMError


class LLMProvider:
    """Pluggable LLM provider via LiteLLM."""

    def __init__(self):
        self.provider = settings.llm_provider
        self.model = settings.llm_model
        self.temperature = settings.llm_temperature
        self.max_tokens = settings.llm_max_tokens

        # Configure LiteLLM
        if settings.llm_api_key:
            if self.provider == "anthropic":
                litellm.anthropic_key = settings.llm_api_key
            elif self.provider == "openai":
                litellm.openai_key = settings.llm_api_key

        if settings.llm_api_base:
            litellm.api_base = settings.llm_api_base

    def _get_model_name(self) -> str:
        if self.provider in ("ollama", "vllm"):
            return f"{self.provider}/{self.model}"
        if self.provider == "yandexgpt":
            return f"yandex/{self.model}"
        return f"{self.provider}/{self.model}"

    async def complete(
        self,
        messages: list[dict],
        tools: list[dict] | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> dict:
        try:
            kwargs = {
                "model": self._get_model_name(),
                "messages": messages,
                "temperature": temperature or self.temperature,
                "max_tokens": max_tokens or self.max_tokens,
            }
            if tools:
                kwargs["tools"] = tools

            response = await acompletion(**kwargs)
            return response.model_dump()
        except Exception as e:
            raise LLMError(f"LLM completion failed: {e}") from e

    async def stream(
        self,
        messages: list[dict],
        tools: list[dict] | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> AsyncGenerator[str, None]:
        try:
            kwargs = {
                "model": self._get_model_name(),
                "messages": messages,
                "temperature": temperature or self.temperature,
                "max_tokens": max_tokens or self.max_tokens,
                "stream": True,
            }
            if tools:
                kwargs["tools"] = tools

            response = await acompletion(**kwargs)
            async for chunk in response:
                delta = chunk.choices[0].delta
                if delta.content:
                    yield delta.content
        except Exception as e:
            raise LLMError(f"LLM streaming failed: {e}") from e


_llm_instance: LLMProvider | None = None


def get_llm() -> LLMProvider:
    global _llm_instance
    if _llm_instance is None:
        _llm_instance = LLMProvider()
    return _llm_instance
