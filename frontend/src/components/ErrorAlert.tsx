import { AlertCircle, RotateCcw } from "lucide-react";

interface ErrorAlertProps {
  message: string;
  onRetry: () => void;
}

export function ErrorAlert({ message, onRetry }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/90 p-5 shadow-2xs sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <h3 className="text-sm font-semibold text-rose-950">
            Не удалось обработать текст встречи
          </h3>
          <p className="mt-1 text-sm text-rose-800">{message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-800 shadow-2xs transition hover:bg-rose-100/70 active:scale-[0.99]"
      >
        <RotateCcw className="h-4 w-4" />
        Повторить запрос
      </button>
    </div>
  );
}