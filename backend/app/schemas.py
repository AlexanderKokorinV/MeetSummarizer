from pydantic import BaseModel, Field, field_validator


class AnalyzeRequest(BaseModel):
    """Модель входного запроса на анализ расшифровки встреч"""

    transcript: str = Field(
        ...,
        min_length=1,
        max_length=30_000,
        description="Текст расшифровки встречи",
    )

    @field_validator("transcript")
    @classmethod
    def validate_not_blank(cls, value: str) -> str:
        """Удаляет пробелы по краям и запрещает пустую расшифровку"""
        cleaned = value.strip()

        if not cleaned:
            raise ValueError("Текст встречи не может быть пустым или состоять только из пробелов")

        return cleaned


class TaskItem(BaseModel):
    """Представляет задачу, извлеченную из обсуждения встречи"""

    description: str = Field(..., min_length=1, max_length=1_000, description="Суть задачи")
    assignee: str | None = Field(
        default=None,
        description="Имя ответственного, только если явно названо на встрече",
    )
    deadline: str | None = Field(
        default=None,
        description="Срок выполнения конкретной задачи, только если явно привязан к ней",
    )

    @field_validator("description")
    @classmethod
    def validate_description_not_blank(cls, value: str) -> str:
        """Запрещает пустое или состоящее из пробелов описание задачи"""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Описание задачи не может состоять только из пробелов.")
        return cleaned


class AnalyzeResponse(BaseModel):
    """Модель результата анализа: резюме встречи и список задач"""

    summary: str = Field(..., min_length=1, description="Краткое резюме встречи")
    tasks: list[TaskItem] = Field(
        default_factory=list,
        description="Список конкретных задач (пустой, если задачи не обсуждались)",
    )
