import json
from unittest.mock import AsyncMock, MagicMock

import pytest
from openai import APITimeoutError, RateLimitError

from backend.app.schemas import AnalyzeResponse
from backend.app.service import LLMServiceError, MeetingAnalyzerService


def _mock_openai_client(content: str | None, finish_reason: str = "stop") -> MagicMock:
    """Создает mock OpenAI-клиента с заданным ответом модели."""
    mock_client = MagicMock()
    mock_message = MagicMock()
    mock_message.content = content

    mock_choice = MagicMock()
    mock_choice.message = mock_message
    mock_choice.finish_reason = finish_reason

    mock_completion = MagicMock()
    mock_completion.choices = [mock_choice]

    mock_client.chat.completions.create = AsyncMock(return_value=mock_completion)
    return mock_client


@pytest.mark.asyncio
async def test_analyze_success():
    raw_json = json.dumps(
        {
            "summary": "Команда договорилась выпустить первую версию в пятницу.",
            "tasks": [
                {"description": "Подготовить макет", "assignee": "Аня", "deadline": None},
                {"description": "Проверить форму", "assignee": "Борис", "deadline": None},
            ],
        },
        ensure_ascii=False,
    )
    # Проверяем заодно очистку markdown-обертки ```json ... ```
    client = _mock_openai_client(f"```json\n{raw_json}\n```")
    service = MeetingAnalyzerService(client=client, model="test-model")

    result = await service.analyze("Текст встречи")

    assert isinstance(result, AnalyzeResponse)
    assert result.summary == "Команда договорилась выпустить первую версию в пятницу."
    assert len(result.tasks) == 2
    assert result.tasks[0].assignee == "Аня"
    assert result.tasks[0].deadline is None


@pytest.mark.asyncio
async def test_analyze_empty_response():
    client = _mock_openai_client("   ")
    service = MeetingAnalyzerService(client=client)

    with pytest.raises(LLMServiceError) as exc_info:
        await service.analyze("Текст встречи")

    assert exc_info.value.status_code == 502
    assert "пустой ответ" in exc_info.value.message.lower()


@pytest.mark.asyncio
async def test_analyze_invalid_json():
    client = _mock_openai_client("Это не валидный JSON, а просто текст")
    service = MeetingAnalyzerService(client=client)

    with pytest.raises(LLMServiceError) as exc_info:
        await service.analyze("Текст встречи")

    assert exc_info.value.status_code == 502
    assert "структуру ответа" in exc_info.value.message.lower()


@pytest.mark.asyncio
async def test_analyze_rate_limit():
    client = MagicMock()
    client.chat.completions.create = AsyncMock(
        side_effect=RateLimitError(
            message="Rate limit exceeded",
            response=MagicMock(status_code=429),
            body=None,
        )
    )
    service = MeetingAnalyzerService(client=client)

    with pytest.raises(LLMServiceError) as exc_info:
        await service.analyze("Текст встречи")

    assert exc_info.value.status_code == 429
    assert "лимит запросов" in exc_info.value.message.lower()


@pytest.mark.asyncio
async def test_analyze_timeout():
    client = MagicMock()
    client.chat.completions.create = AsyncMock(
        side_effect=APITimeoutError(request=MagicMock())
    )
    service = MeetingAnalyzerService(client=client)

    with pytest.raises(LLMServiceError) as exc_info:
        await service.analyze("Текст встречи")

    assert exc_info.value.status_code == 504


@pytest.mark.asyncio
async def test_analyze_without_api_key(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    service = MeetingAnalyzerService(client=None)

    with pytest.raises(LLMServiceError) as exc_info:
        await service.analyze("Текст встречи")

    assert exc_info.value.status_code == 500
    assert "llm_api_key" in exc_info.value.message.lower()


@pytest.mark.asyncio
async def test_analyze_truncated_response():
    client = _mock_openai_client('{"summary": "Обрезанный ответ...', finish_reason="length")
    service = MeetingAnalyzerService(client=client)

    with pytest.raises(LLMServiceError) as exc_info:
        await service.analyze("Текст встречи")

    assert exc_info.value.status_code == 502
    assert "слишком длинным" in exc_info.value.message.lower()