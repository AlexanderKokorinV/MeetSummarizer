import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

describe("MeetSummarizer App", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("показывает ошибку валидации и не отправляет запрос при пустом вводе или пробелах", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(<App />);

    const textarea = screen.getByLabelText(
      /текст расшифровки встречи/i,
    );

    const submitButton = screen.getByRole("button", {
      name: /сформировать итоги/i,
    });

    // 1. Клик по пустому полю
    await user.click(submitButton);

    expect(screen.getByRole("alert")).toHaveTextContent(
      /введите текст встречи/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();

    // 2. Ввод одних пробелов и переносов строк
    await user.type(textarea, "   \n  ");
    await user.click(submitButton);

    expect(screen.getByRole("alert")).toHaveTextContent(
      /введите текст встречи/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("показывает сообщение при сетевой ошибке и сохраняет введенный текст", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new TypeError("Failed to fetch"),
    );

    render(<App />);

    const textarea = screen.getByLabelText(
      /текст расшифровки встречи/i,
    ) as HTMLTextAreaElement;

    const meetingText = "Обсудили запуск нового продукта.";

    await user.type(textarea, meetingText);

    await user.click(
      screen.getByRole("button", { name: /сформировать итоги/i }),
    );

    expect(
      await screen.findByText(/не удалось связаться с сервером/i),
    ).toBeInTheDocument();

    expect(textarea.value).toBe(meetingText);
  });

  it("показывает индикатор загрузки во время анализа", async () => {
    const user = userEvent.setup();

    let resolveFetch!: (response: Response) => void;

    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, "fetch").mockReturnValue(fetchPromise);

    render(<App />);

    await user.type(
      screen.getByLabelText(/текст расшифровки встречи/i),
      "Обсудили план разработки.",
    );

    await user.click(
      screen.getByRole("button", { name: /сформировать итоги/i }),
    );

    // Пока сервер не ответил, должен отображаться индикатор загрузки
    expect(
      screen.getByText(
        /анализируем расшифровку и выделяем договоренности/i,
      ),
    ).toBeInTheDocument();

    // Имитируем успешный ответ сервера
    resolveFetch(
      new Response(
        JSON.stringify({
          summary: "Обсудили план разработки.",
          tasks: [],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    // Дожидаемся результата и проверяем исчезновение индикатора
    expect(
      await screen.findByText("Обсудили план разработки."),
    ).toBeInTheDocument();

    expect(
      screen.queryByText(
        /анализируем расшифровку и выделяем договоренности/i,
      ),
    ).not.toBeInTheDocument();
  });

  it("отображает резюме и задачи после успешного ответа сервера", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          summary: "Команда договорилась выпустить первую версию в пятницу.",
          tasks: [
            {
              description: "Подготовить макет",
              assignee: "Аня",
              deadline: null,
            },
            {
              description: "Проверить форму",
              assignee: "Борис",
              deadline: null,
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    render(<App />);

    const textarea = screen.getByLabelText(
      /текст расшифровки встречи/i,
    );

    await user.type(
      textarea,
      "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
    );

    await user.click(
      screen.getByRole("button", { name: /сформировать итоги/i }),
    );

    expect(
      await screen.findByText(
        "Команда договорилась выпустить первую версию в пятницу.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByText("Подготовить макет")).toBeInTheDocument();
    expect(screen.getByText("Аня")).toBeInTheDocument();
    expect(screen.getByText("Проверить форму")).toBeInTheDocument();
    expect(screen.getByText("Борис")).toBeInTheDocument();
  });

  it("сообщает, если на встрече не обсуждались задачи", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          summary: "Обсудили текущие метрики, новых задач не ставили.",
          tasks: [],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    render(<App />);

    await user.type(
      screen.getByLabelText(/текст расшифровки встречи/i),
      "Просто обсудили текущие показатели.",
    );

    await user.click(
      screen.getByRole("button", { name: /сформировать итоги/i }),
    );

    expect(
      await screen.findByText(
        /на этой встрече конкретные задачи не обсуждались/i,
      ),
    ).toBeInTheDocument();
  });

  it("сохраняет введенный текст при ошибке и позволяет повторить запрос", async () => {
    const user = userEvent.setup();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            detail: "Превышено время ожидания ответа от нейросети.",
          }),
          {
            status: 504,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            summary: "Успешное резюме после повтора.",
            tasks: [],
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      );

    render(<App />);

    const textarea = screen.getByLabelText(
      /текст расшифровки встречи/i,
    ) as HTMLTextAreaElement;

    const meetingText = "Важный текст встречи, который нельзя потерять.";

    await user.type(textarea, meetingText);

    await user.click(
      screen.getByRole("button", { name: /сформировать итоги/i }),
    );

    // Проверяем сообщение об ошибке и сохранность текста
    expect(
      await screen.findByText(
        /превышено время ожидания ответа от нейросети/i,
      ),
    ).toBeInTheDocument();

    expect(textarea.value).toBe(meetingText);

    // Нажимаем "Повторить запрос"
    await user.click(
      screen.getByRole("button", { name: /повторить запрос/i }),
    );

    expect(fetchSpy).toHaveBeenCalledTimes(2);

    expect(
      await screen.findByText("Успешное резюме после повтора."),
    ).toBeInTheDocument();
  });

  it("показывает ошибку, если текст превышает максимальную длину", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(<App />);

    const textarea = screen.getByLabelText(
      /текст расшифровки встречи/i,
    );

    const longText = "А".repeat(30_001);

    fireEvent.change(textarea, {
      target: { value: longText },
    });

    await user.click(
      screen.getByRole("button", { name: /сформировать итоги/i }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      /текст слишком длинный/i,
    );

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("подставляет текст пресета, копирует итоги и очищает форму", async () => {
    const user = userEvent.setup();

    const writeTextMock = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          summary: "Резюме из пресета.",
          tasks: [
            {
              description: "Сделать задачу",
              assignee: "Аня",
              deadline: "завтра",
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    render(<App />);

    // 1. Клик по пресету
    await user.click(
      screen.getByRole("button", { name: /пример из тз/i }),
    );

    const textarea = screen.getByLabelText(
      /текст расшифровки встречи/i,
    ) as HTMLTextAreaElement;

    expect(textarea.value).toContain(
      "Договорились выпустить первую версию в пятницу",
    );

    // 2. Отправка через Ctrl+Enter
    await user.type(textarea, "{Control>}{Enter}{/Control}");

    expect(
      await screen.findByText("Резюме из пресета."),
    ).toBeInTheDocument();

    // 3. Копирование результата
    await user.click(
      screen.getByRole("button", { name: /скопировать итоги/i }),
    );

    expect(writeTextMock).toHaveBeenCalledTimes(1);

    expect(writeTextMock).toHaveBeenCalledWith(
      expect.stringContaining("Резюме из пресета."),
    );

    expect(writeTextMock).toHaveBeenCalledWith(
      expect.stringContaining("Сделать задачу"),
    );

    // 4. Очистка формы
    await user.click(
      screen.getByRole("button", { name: /очистить/i }),
    );

    expect(textarea.value).toBe("");

    expect(
      screen.queryByText("Резюме из пресета."),
    ).not.toBeInTheDocument();
  });
});