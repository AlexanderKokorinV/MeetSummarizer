import { useState } from "react";
import {
  Calendar,
  Check,
  CheckSquare,
  Copy,
  FileText,
  User,
} from "lucide-react";
import type { AnalyzeResponse } from "../types/meeting";

interface ResultViewProps {
  result: AnalyzeResponse;
}

export function ResultView({ result }: ResultViewProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const handleCopy = async () => {
    const tasksText =
      result.tasks.length > 0
        ? result.tasks
            .map((task) => {
              const parts = [task.description];

              if (task.assignee) parts.unshift(`${task.assignee} —`);
              if (task.deadline) parts.push(`(срок: ${task.deadline})`);

              return `• ${parts.join(" ")}`;
            })
            .join("\n")
        : "На встрече задачи не обсуждались.";

    const formatted = `Резюме встречи:\n${result.summary}\n\nЗадачи:\n${tasksText}`;

    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setCopyError(false);

      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  };

  return (
    <section
      aria-label="Результаты анализа встречи"
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-800">
          Итоги встречи
        </h2>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Скопировано</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Скопировать итоги</span>
            </>
          )}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {copied ? "Результаты скопированы в буфер обмена" : ""}
        {copyError ? "Не удалось скопировать результаты" : ""}
      </p>

      {copyError && (
        <p
          role="alert"
          className="text-sm font-medium text-rose-600"
        >
          Не удалось скопировать результаты. Проверьте разрешения браузера.
        </p>
      )}

      {/* Раздел 1: Краткое резюме встречи */}
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-indigo-600">
          <FileText className="h-5 w-5" />
          <h3 className="text-base font-semibold text-slate-900">
            Резюме встречи
          </h3>
        </div>

        <p className="text-sm leading-relaxed text-slate-700">
          {result.summary}
        </p>
      </article>

      {/* Раздел 2: Список задач */}
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600">
            <CheckSquare className="h-5 w-5" />
            <h3 className="text-base font-semibold text-slate-900">
              Задачи
            </h3>
          </div>

          {result.tasks.length > 0 && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {result.tasks.length}
            </span>
          )}
        </div>

        {result.tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
            На этой встрече конкретные задачи не обсуждались.
          </div>
        ) : (
          <ul className="space-y-3">
            {result.tasks.map((task, index) => (
              <li
                key={`${task.description}-${index}`}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
              >
                <span className="text-sm font-medium text-slate-800">
                  {task.description}
                </span>

                {(task.assignee || task.deadline) && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {task.assignee && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                        <User className="h-3.5 w-3.5 text-indigo-500" />
                        {task.assignee}
                      </span>
                    )}

                    {task.deadline && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                        <Calendar className="h-3.5 w-3.5 text-amber-600" />
                        {task.deadline}
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}