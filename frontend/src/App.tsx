import { useState } from "react";
import { MessageSquareText } from "lucide-react";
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-5 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <MessageSquareText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              MeetSummarizer
            </h1>
            <p className="text-xs text-slate-500">
              Краткое резюме и список задач из расшифровки встречи за секунды
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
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
      </main>
    </div>
  );
}

export default App;