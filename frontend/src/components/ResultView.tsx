import { useState } from "react";
import {
  Calendar,
  Check,
  CheckSquare,
  Copy,
  Download,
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
  const [completedTasks, setCompletedTasks] = useState<Record<number, boolean>>(
    {},
  );

  const toggleTask = (index: number) => {
    setCompletedTasks((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const formatMarkdown = () => {
    const tasksText =
      result.tasks.length > 0
        ? result.tasks
            .map((task, idx) => {
              const checkbox = completedTasks[idx] ? "[x]" : "[ ]";
              const parts = [task.description];
              if (task.assignee) parts.unshift(`**${task.assignee}** —`);
              if (task.deadline) parts.push(`*(срок: ${task.deadline})*`);
              return `- ${checkbox} ${parts.join(" ")}`;
            })
            .join("\n")
        : "На встрече задачи не обсуждались.";

    return `## Резюме встречи\n\n${result.summary}\n\n## Задачи\n\n${tasksText}\n`;
  };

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

  const handleDownloadMarkdown = () => {
    const blob = new Blob([formatMarkdown()], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meeting-summary-${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const completedCount = Object.values(completedTasks).filter(Boolean).length;

  return (
    <section
      aria-label="Результаты анализа встречи"
      className="space-y-4 transition-all duration-300"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-zinc-900">
          Итоги встречи
        </h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 shadow-2xs transition hover:border-stone-300 hover:bg-stone-50 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Скачать .md</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 shadow-2xs transition hover:border-stone-300 hover:bg-stone-50 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2"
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
      </div>

      <p aria-live="polite" className="sr-only">
        {copied ? "Результаты скопированы в буфер обмена" : ""}
        {copyError ? "Не удалось скопировать результаты" : ""}
      </p>

      {copyError && (
        <p role="alert" className="text-sm font-medium text-rose-600">
          Не удалось скопировать результаты. Проверьте разрешения браузера.
        </p>
      )}

      {/* Раздел 1: Краткое резюме встречи */}
      <article className="rounded-2xl border border-stone-200/90 border-l-4 border-l-emerald-600 bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-emerald-700">
          <FileText className="h-5 w-5" />
          <h3 className="text-base font-semibold text-zinc-900">
            Резюме встречи
          </h3>
        </div>

        <p className="text-sm leading-relaxed text-zinc-700">
          {result.summary}
        </p>
      </article>

      {/* Раздел 2: Список задач */}
      <article className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckSquare className="h-5 w-5" />
            <h3 className="text-base font-semibold text-zinc-900">Задачи</h3>
          </div>

          {result.tasks.length > 0 && (
            <span className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-700">
              {completedCount > 0
                ? `${completedCount} / ${result.tasks.length}`
                : result.tasks.length}
            </span>
          )}
        </div>

        {result.tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/70 p-4 text-sm text-zinc-500">
            На этой встрече конкретные задачи не обсуждались.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {result.tasks.map((task, index) => {
              const isDone = Boolean(completedTasks[index]);
              return (
                <li
                  key={`${task.description}-${index}`}
                  className={`flex flex-col justify-between gap-2.5 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                    isDone
                      ? "border-stone-200/60 bg-stone-50/40"
                      : "border-stone-200/80 bg-stone-50/70 hover:border-stone-300 hover:bg-stone-50"
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => toggleTask(index)}
                      className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-zinc-900 focus:ring-zinc-900"
                    />
                    <span
                      className={`text-sm font-medium transition ${
                        isDone
                          ? "text-zinc-400 line-through"
                          : "text-zinc-800"
                      }`}
                    >
                      {task.description}
                    </span>
                  </label>

                  {(task.assignee || task.deadline) && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 pl-7 sm:pl-0">
                      {task.assignee && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                            isDone
                              ? "border-stone-200/70 bg-white/60 text-zinc-400"
                              : "border-stone-200 bg-white text-zinc-700 shadow-2xs"
                          }`}
                        >
                          <User className="h-3.5 w-3.5 text-emerald-600" />
                          {task.assignee}
                        </span>
                      )}

                      {task.deadline && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                            isDone
                              ? "border-amber-200/50 bg-amber-50/50 text-amber-600/60"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5 text-amber-600" />
                          {task.deadline}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </article>
    </section>
  );
}