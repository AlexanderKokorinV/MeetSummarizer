from collections.abc import Callable, Generator, Iterator

import pytest
from fastapi.testclient import TestClient

from backend.app.main import app, get_analyzer_service
from backend.app.service import MeetingAnalyzerService


@pytest.fixture
def client() -> Iterator[TestClient]:
    """Создает тестовый HTTP-клиент и запускает lifespan приложения."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def override_analyzer() -> Generator[
    Callable[[MeetingAnalyzerService], None],
    None,
    None,
]:
    """Позволяет подменять AI-сервис на время теста."""

    original_overrides = app.dependency_overrides.copy()

    def set_service(service: MeetingAnalyzerService) -> None:
        app.dependency_overrides[get_analyzer_service] = lambda: service

    yield set_service

    app.dependency_overrides.clear()
    app.dependency_overrides.update(original_overrides)
