import os
import re

from openai import APIError, APITimeoutError, AsyncOpenAI, RateLimitError
from pydantic import ValidationError

from backend.app.prompts import SYSTEM_PROMPT
from backend.app.schemas import AnalyzeResponse


class LLMServiceError(Exception):
    """Ошибка при обращении к LLM или обработке ее ответа."""

    def __init__(self, message: str, status_code: int = 502):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _strip_markdown_fences(raw_text: str) -> str:
    """Удаляет Markdown-обертку, если модель вернула JSON внутри code fence."""

    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)

    return cleaned.strip()


class MeetingAnalyzerService:
    """Обеспечивает взаимодействие с LLM для анализа расшифровок встреч"""

    def __init__(
        self,
        client: AsyncOpenAI | None = None,
        model: str | None = None,
    ):
        self.model = model or os.getenv(
            "LLM_MODEL",
            "nvidia/nemotron-3-ultra-550b-a55b:free",
        )
        self.client: AsyncOpenAI | None

        if client is not None:
            # Позволяет передавать готовый клиент, например в тестах.
            self.client = client
        else:
            api_key = os.getenv("LLM_API_KEY")

            if not api_key:
                self.client = None
            else:
                base_url = os.getenv(
                    "LLM_BASE_URL",
                    "https://openrouter.ai/api/v1",
                )

                self.client = AsyncOpenAI(
                    api_key=api_key,
                    base_url=base_url,
                    timeout=45.0,
                )

    async def analyze(self, transcript: str) -> AnalyzeResponse:
        """Отправляет расшифровку в LLM и валидирует структурированный ответ"""
        if self.client is None:
            raise LLMServiceError(
                "На сервере не настроен ключ LLM_API_KEY.",
                status_code=500,
            )

        try:
            completion = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": transcript},
                ],
                temperature=0.1,
            )

        except APITimeoutError as exc:
            raise LLMServiceError(
                "Превышено время ожидания ответа от нейросети. Попробуйте повторить запрос.",
                status_code=504,
            ) from exc

        except RateLimitError as exc:
            raise LLMServiceError(
                "Превышен лимит запросов к API модели. Подождите немного и повторите попытку.",
                status_code=429,
            ) from exc

        except APIError as exc:
            raise LLMServiceError(
                "Ошибка внешнего сервиса ИИ. Попробуйте позже.",
                status_code=502,
            ) from exc

        if not completion.choices:
            raise LLMServiceError(
                "Модель не вернула результат. Попробуйте повторить запрос.",
                status_code=502,
            )

        choice = completion.choices[0]

        if choice.finish_reason == "length":
            raise LLMServiceError(
                "Ответ модели оказался слишком длинным и был обрезан. Попробуйте повторить запрос.",
                status_code=502,
            )

        raw_content = choice.message.content

        if not raw_content or not raw_content.strip():
            raise LLMServiceError(
                "Модель вернула пустой ответ. Попробуйте повторить запрос.",
                status_code=502,
            )

        cleaned_json = _strip_markdown_fences(raw_content)

        try:
            return AnalyzeResponse.model_validate_json(cleaned_json)

        except ValidationError as exc:
            raise LLMServiceError(
                "Не удалось распознать структуру ответа от модели. Попробуйте повторить запрос.",
                status_code=502,
            ) from exc
