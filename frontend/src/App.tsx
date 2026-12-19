import { useState } from "react";
import {
  CheckCircle2,
  FileText,
  ListChecks,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { analyzeTranscript, ApiError } from "./api/analyze";
import { ErrorAlert } from "./components/ErrorAlert";
import { LoadingSkeleton } from "./components/LoadingSkeleton";
import { ResultView } from "./components/ResultView";
import { TranscriptForm } from "./components/TranscriptForm";
import type { AnalyzeResponse } from "./types/meeting";

const MAX_LENGTH = 30_000;

export function App() {
  const [transcript, setTranscript] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const handleTranscriptChange = (value: string) => {
    setTranscript(value);

    if (validationError) {
      setValidationError(null);
    }

    if (apiError) {
      setApiError(null);
    }
  };

  const handleClear = () => {
    setTranscript("");
    setValidationError(null);
    setApiError(null);
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (isLoading) return;

    const trimmed = transcript.trim();

    if (!trimmed) {
      setValidationError(
        "Пожалуйста, введите текст встречи перед запуском анализа.",
      );
      return;
    }

    if (trimmed.length > MAX_LENGTH) {
      setValidationError(
        `Текст слишком длинный (${trimmed.length.toLocaleString("ru-RU")} символов). Максимум — ${MAX_LENGTH.toLocaleString("ru-RU")}.`,
      );
      return;
    }

    setValidationError(null);
    setApiError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const data = await analyzeTranscript({ transcript: trimmed });
      setResult(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError("Произошла непредвиденная ошибка. Попробуйте ещё раз.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col text-zinc-900">
      <header className="sticky top-0 z-10 border-b border-stone-200/80 bg-[#FAF9F6]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-xs">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-900">
                MeetSummarizer
              </h1>
              <p className="text-xs text-zinc-500">
                Краткое резюме и список задач из расшифровки встречи
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 shadow-2xs sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>AI-анализ без додумывания</span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <TranscriptForm
          transcript={transcript}
          validationError={validationError}
          isLoading={isLoading}
          onChange={handleTranscriptChange}
          onClear={handleClear}
          onSubmit={handleAnalyze}
        />

        {isLoading && <LoadingSkeleton />}

        {!isLoading && apiError && (
          <ErrorAlert message={apiError} onRetry={handleAnalyze} />
        )}

        {!isLoading && !apiError && result && <ResultView result={result} />}

        {!isLoading && !apiError && !result && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300/90 bg-white/80 px-6 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-zinc-900">
              Здесь появятся итоги встречи
            </h2>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-zinc-500">
              Вставьте расшифровку разговора выше или выберите один из готовых
              примеров, чтобы получить структурированный разбор.
            </p>

            <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
              <div className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                <FileText className="mb-1.5 h-4 w-4 text-emerald-700" />
                <div className="text-xs font-semibold text-zinc-800">
                  Резюме
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500">
                  Главные решения и итоги
                </div>
              </div>
              <div className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                <ListChecks className="mb-1.5 h-4 w-4 text-emerald-700" />
                <div className="text-xs font-semibold text-zinc-800">
                  Задачи
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500">
                  Чёткий список поручений
                </div>
              </div>
              <div className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                <CheckCircle2 className="mb-1.5 h-4 w-4 text-emerald-700" />
                <div className="text-xs font-semibold text-zinc-800">
                  Факты
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500">
                  Сроки только из текста
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-stone-200/80 bg-white/70 py-4">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-zinc-400 sm:px-6">
          <span>MeetSummarizer • Подведение итогов рабочих встреч</span>
          <span className="font-mono">React + TypeScript • FastAPI</span>
        </div>
      </footer>
    </div>
  );
}

export default App;