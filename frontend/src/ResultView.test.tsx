import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResultView } from "./components/ResultView";
import type { AnalyzeResponse } from "../types/meeting";
import userEvent from "@testing-library/user-event";
import { afterEach, vi } from "vitest";

describe("ResultView", () => {

  // 1. Базовое отображение резюме
  it("отображает краткое резюме встречи", () => {
    const result: AnalyzeResponse = {
      summary: "Команда обсудила запуск нового продукта.",
      tasks: [],
    };

    render(<ResultView result={result} />);

    expect(
      screen.getByText("Команда обсудила запуск нового продукта."),
    ).toBeInTheDocument();
  });

  // 2. Список задач и счетчик
  it("отображает список задач и количество задач", () => {
    const result: AnalyzeResponse = {
      summary: "Обсудили план разработки.",
      tasks: [
        {
          description: "Подготовить макет",
          assignee: "Анна",
          deadline: "20 декабря",
        },
        {
          description: "Проверить форму",
          assignee: "Борис",
          deadline: null,
        },
      ],
    };

    render(<ResultView result={result} />);

    expect(screen.getByText("Подготовить макет")).toBeInTheDocument();
    expect(screen.getByText("Проверить форму")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  // 3. Корректная обработка необязательных assignee и deadline
  it("отображает ответственного и срок только при их наличии", () => {
    const result: AnalyzeResponse = {
      summary: "Обсудили задачи команды.",
      tasks: [
        {
          description: "Подготовить документацию",
          assignee: "Анна",
          deadline: "22 декабря",
        },
        {
          description: "Проверить интеграцию",
          assignee: null,
          deadline: null,
        },
      ],
    };

    render(<ResultView result={result} />);

    expect(screen.getByText("Анна")).toBeInTheDocument();
    expect(screen.getByText("22 декабря")).toBeInTheDocument();

    expect(
      screen.queryByText("Ответственный не назначен"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("Проверить интеграцию"),
    ).toBeInTheDocument();
  });

  // 4. Пустое состояние, когда задач нет
  it("показывает сообщение, если список задач пуст", () => {
    const result: AnalyzeResponse = {
      summary: "Обсудили текущие показатели.",
      tasks: [],
    };

    render(<ResultView result={result} />);

    expect(
      screen.getByText(
        "На этой встрече конкретные задачи не обсуждались.",
      ),
    ).toBeInTheDocument();

    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  // 5. Проверяет правильное формирование итогового текста: резюме, задача, ответственный и срок
  it("копирует резюме и задачи в буфер обмена", async () => {
    const user = userEvent.setup();

    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const result: AnalyzeResponse = {
      summary: "Обсудили запуск продукта.",
      tasks: [
        {
          description: "Подготовить макет",
          assignee: "Анна",
          deadline: "20 декабря",
        },
      ],
    };

    render(<ResultView result={result} />);

    await user.click(
      screen.getByRole("button", { name: "Скопировать итоги" }),
    );

    expect(writeText).toHaveBeenCalledWith(
      "Резюме встречи:\nОбсудили запуск продукта.\n\nЗадачи:\n• Анна — Подготовить макет (срок: 20 декабря)",
    );

    expect(
      await screen.findByText("Результаты скопированы в буфер обмена"),
    ).toBeInTheDocument();
  });

  // 6. Имитирует отказ браузера и проверяет, что пользователь получает понятное сообщение об ошибке
  it("показывает ошибку, если браузер не разрешил копирование", async () => {
    const user = userEvent.setup();

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Permission denied")),
      },
    });

    const result: AnalyzeResponse = {
      summary: "Обсудили текущий статус.",
      tasks: [],
    };

    render(<ResultView result={result} />);

    await user.click(
      screen.getByRole("button", { name: "Скопировать итоги" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Проверьте разрешения браузера",
    );
  });
});