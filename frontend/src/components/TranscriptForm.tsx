import type { FormEvent, KeyboardEvent } from "react";
import { Eraser, Sparkles } from "lucide-react";
import { TRANSCRIPT_PRESETS } from "../constants/presets";

const MAX_LENGTH = 30_000;

interface TranscriptFormProps {
  transcript: string;
  validationError: string | null;
  isLoading: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
  onSubmit: () => void;
}

export function TranscriptForm({
  transcript,
  validationError,
  isLoading,
  onChange,
  onClear,
  onSubmit,
}: TranscriptFormProps) {
  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isLoading) {
        return;
    }

    onSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key === "Enter" &&
      !isLoading &&
      transcript.trim()
    ) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="transcript-input"
          className="text-sm font-semibold text-slate-800"
        >
          Текст расшифровки встречи
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-slate-400">Примеры:</span>

          {TRANSCRIPT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isLoading}
              onClick={() => onChange(preset.text)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <textarea
          id="transcript-input"
          rows={7}
          maxLength={MAX_LENGTH}
          value={transcript}
          disabled={isLoading}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Вставьте расшифровку разговора, например: «Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.»"
          aria-invalid={Boolean(validationError)}
          aria-describedby={
            validationError ? "transcript-error" : undefined
          }
          className={`w-full resize-y rounded-xl border bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            validationError
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
              : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
          }`}
        />
      </div>

      {validationError && (
        <p
          id="transcript-error"
          role="alert"
          className="mt-2 text-sm font-medium text-rose-600"
        >
          {validationError}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span>
            {transcript.length.toLocaleString("ru-RU")} /{" "}
            {MAX_LENGTH.toLocaleString("ru-RU")} символов
          </span>

          <span className="hidden sm:inline">
            • Ctrl + Enter для запуска
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {transcript.length > 0 && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Eraser className="h-4 w-4" />
              Очистить
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-400"
          >
            <Sparkles className="h-4 w-4" />
            {isLoading ? "Анализируем..." : "Сформировать итоги"}
          </button>
        </div>
      </div>
    </form>
  );
}