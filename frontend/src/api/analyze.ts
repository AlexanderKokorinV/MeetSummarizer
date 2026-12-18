import type { AnalyzeRequest, AnalyzeResponse } from "../types/meeting";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function analyzeTranscript(
  payload: AnalyzeRequest,
  signal?: AbortSignal,
): Promise<AnalyzeResponse> {
  let response: Response;

  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      "Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте снова.",
      0,
    );
  }

  if (!response.ok) {
    let errorMessage = `Ошибка сервера (${response.status}). Попробуйте повторить запрос.`;

    try {
      const errorData = await response.json();
      if (typeof errorData?.detail === "string") {
        errorMessage = errorData.detail;
      } else if (Array.isArray(errorData?.detail) && errorData.detail[0]?.msg) {
        errorMessage = errorData.detail[0].msg;
      }
    } catch {
      // Оставляем сообщение по умолчанию, если тело ответа не JSON
    }

    throw new ApiError(errorMessage, response.status);
  }

  return (await response.json()) as AnalyzeResponse;
}