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
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !isLoading) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="transcript-input"
          className="text-sm font-semibold text-zinc-900"
        >
          Текст расшифровки встречи
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-zinc-400">Примеры:</span>
          {TRANSCRIPT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isLoading}
              onClick={() => onChange(preset.text)}
              className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-zinc-600 transition hover:border-zinc-400 hover:bg-white hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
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
          value={transcript}
          disabled={isLoading}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Вставьте расшифровку разговора, например: «Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.»"
          aria-invalid={Boolean(validationError)}
          aria-describedby={validationError ? "transcript-error" : undefined}
          className={`w-full resize-y rounded-xl border bg-stone-50/60 p-4 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 transition focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            validationError
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
              : "border-stone-200 focus:border-zinc-900 focus:ring-zinc-900/10"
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
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="font-mono">
            {transcript.length.toLocaleString("ru-RU")} /{" "}
            {MAX_LENGTH.toLocaleString("ru-RU")}
          </span>
          <span className="hidden sm:inline">• Ctrl + Enter для запуска</span>
        </div>

        <div className="flex items-center gap-2.5">
          {transcript.length > 0 && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-600 transition hover:border-stone-300 hover:bg-stone-50 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Eraser className="h-4 w-4" />
              Очистить
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-400"
          >
            <Sparkles className="h-4 w-4" />
            {isLoading ? "Анализируем..." : "Сформировать итоги"}
          </button>
        </div>
      </div>
    </form>
  );
}