import pytest
from pydantic import ValidationError

from backend.app.schemas import AnalyzeRequest, AnalyzeResponse, TaskItem


def test_analyze_request_valid():
    req = AnalyzeRequest(transcript="  Договорились выпустить релиз в пятницу.  ")
    assert req.transcript == "Договорились выпустить релиз в пятницу."


def test_analyze_request_empty_transcript():
    with pytest.raises(ValidationError):
        AnalyzeRequest(transcript="")


def test_analyze_request_whitespace_transcript():
    with pytest.raises(ValidationError):
        AnalyzeRequest(transcript="   \n\t   ")


def test_analyze_request_transcript_too_long():
    too_long_text = "а" * 30_001
    with pytest.raises(ValidationError):
        AnalyzeRequest(transcript=too_long_text)


def test_task_item_valid():
    task = TaskItem(
        description="Подготовить макет",
        assignee="Аня",
        deadline="до среды",
    )
    assert task.description == "Подготовить макет"
    assert task.assignee == "Аня"
    assert task.deadline == "до среды"


def test_task_item_optional_fields():
    task = TaskItem(description="Проверить форму")
    assert task.assignee is None
    assert task.deadline is None


def test_task_item_empty_description():
    with pytest.raises(ValidationError):
        TaskItem(description="", assignee="Борис")


def test_analyze_response_without_tasks():
    resp = AnalyzeResponse(summary="Обсудили метрики, новых задач не ставили.")
    assert resp.summary == "Обсудили метрики, новых задач не ставили."
    assert resp.tasks == []


def test_analyze_response_valid():
    resp = AnalyzeResponse(
        summary="Команда договорилась выпустить первую версию в пятницу.",
        tasks=[
            TaskItem(description="Подготовить макет", assignee="Аня", deadline=None),
            TaskItem(description="Проверить форму", assignee="Борис", deadline=None),
        ],
    )
    assert len(resp.tasks) == 2
    assert resp.tasks[0].assignee == "Аня"
    assert resp.tasks[0].deadline is None
    assert resp.summary == "Команда договорилась выпустить первую версию в пятницу."
    assert resp.tasks[0].description == "Подготовить макет"
    assert resp.tasks[1].description == "Проверить форму"
    assert resp.tasks[1].assignee == "Борис"
    assert resp.tasks[1].deadline is None


def test_task_item_whitespace_description():
    with pytest.raises(ValidationError):
        TaskItem(description="   \n\t  ", assignee="Аня")


def test_analyze_request_max_length():
    boundary_text = "а" * 30_000
    req = AnalyzeRequest(transcript=boundary_text)
    assert len(req.transcript) == 30_000
