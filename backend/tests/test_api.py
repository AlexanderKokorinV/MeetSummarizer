import json
from collections.abc import Callable
from typing import Any
from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from openai import APITimeoutError

from backend.app.service import MeetingAnalyzerService


def _mock_service_with_response(
    payload: dict[str, Any],
) -> MeetingAnalyzerService:
    """Создает AI-сервис с замоканным ответом модели."""
    mock_openai = MagicMock()

    mock_message = MagicMock()
    mock_message.content = json.dumps(payload, ensure_ascii=False)

    mock_choice = MagicMock()
    mock_choice.message = mock_message
    mock_choice.finish_reason = "stop"

    mock_completion = MagicMock()
    mock_completion.choices = [mock_choice]

    mock_openai.chat.completions.create = AsyncMock(
        return_value=mock_completion
    )

    return MeetingAnalyzerService(
        client=mock_openai,
        model="test-model",
    )


def test_health_check(client: TestClient):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_reject_empty_and_whitespace_transcript(
    client: TestClient,
):
    invalid_texts = ["", "   ", "\n\t  "]

    for invalid_text in invalid_texts:
        response = client.post(
            "/api/analyze",
            json={"transcript": invalid_text},
        )

        assert response.status_code == 422


def test_analyze_success_with_tasks_and_null_deadlines(
    client: TestClient,
    override_analyzer: Callable[[MeetingAnalyzerService], None],
):
    fake_llm_output = {
        "summary": "Команда договорилась выпустить первую версию в пятницу.",
        "tasks": [
            {
                "description": "Подготовить макет",
                "assignee": "Аня",
                "deadline": None,
            },
            {
                "description": "Проверить форму",
                "assignee": "Борис",
                "deadline": None,
            },
        ],
    }

    service = _mock_service_with_response(fake_llm_output)
    override_analyzer(service)

    response = client.post(
        "/api/analyze",
        json={
            "transcript": (
                "Договорились выпустить первую версию в пятницу. "
                "Аня подготовит макет, Борис проверит форму."
            )
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["summary"] == fake_llm_output["summary"]
    assert len(data["tasks"]) == 2
    assert data["tasks"][0]["assignee"] == "Аня"
    assert data["tasks"][0]["deadline"] is None
    assert data["tasks"][1]["assignee"] == "Борис"

    service.client.chat.completions.create.assert_awaited_once()


def test_analyze_meeting_without_tasks(
    client: TestClient,
    override_analyzer: Callable[[MeetingAnalyzerService], None],
):
    fake_llm_output = {
        "summary": "Обсудили текущие метрики, новых задач не ставили.",
        "tasks": [],
    }

    service = _mock_service_with_response(fake_llm_output)
    override_analyzer(service)

    response = client.post(
        "/api/analyze",
        json={"transcript": "Просто поболтали про метрики."},
    )

    assert response.status_code == 200
    assert response.json()["tasks"] == []

    service.client.chat.completions.create.assert_awaited_once()


def test_analyze_llm_timeout_returns_504(
    client: TestClient,
    override_analyzer: Callable[[MeetingAnalyzerService], None],
):
    mock_openai = MagicMock()

    mock_openai.chat.completions.create = AsyncMock(
        side_effect=APITimeoutError(request=MagicMock())
    )

    service = MeetingAnalyzerService(
        client=mock_openai,
        model="test-model",
    )
    override_analyzer(service)

    response = client.post(
        "/api/analyze",
        json={"transcript": "Тестовый текст встречи."},
    )

    assert response.status_code == 504
    assert "время ожидания" in response.json()["detail"].lower()
