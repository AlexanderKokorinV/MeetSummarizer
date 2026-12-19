import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.app.schemas import AnalyzeRequest, AnalyzeResponse
from backend.app.service import LLMServiceError, MeetingAnalyzerService

# Загружаем настройки из .env.
load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Управляет жизненным циклом AI-сервиса приложения"""
    analyzer_service = MeetingAnalyzerService()
    app.state.analyzer_service = analyzer_service

    try:
        yield
    finally:
        if analyzer_service.client is not None:
            await analyzer_service.client.close()


app = FastAPI(
    title="MeetSummarizer API",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)


def get_allowed_origins() -> list[str]:
    """Возвращает список разрешенных frontend-доменов из окружения."""
    origins = os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173",
    )

    return [origin.strip() for origin in origins.split(",") if origin.strip()]


app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


def get_analyzer_service(request: Request) -> MeetingAnalyzerService:
    """Получает общий экземпляр AI-сервиса из состояния приложения"""
    service: MeetingAnalyzerService | None = getattr(request.app.state, "analyzer_service", None)

    if service is None:
        raise RuntimeError("AI-сервис не был инициализирован.")

    return service


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    """Проверяет доступность API"""
    return {"status": "ok"}


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_meeting(
    payload: AnalyzeRequest,
    service: MeetingAnalyzerService = Depends(get_analyzer_service),
) -> AnalyzeResponse:
    """Анализирует расшифровку встречи и возвращает резюме с задачами"""
    try:
        return await service.analyze(payload.transcript)

    except LLMServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        ) from exc
