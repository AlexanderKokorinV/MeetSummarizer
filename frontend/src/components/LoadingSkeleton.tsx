import { Loader2 } from "lucide-react";

export function LoadingSkeleton() {
  return (
    <section
      aria-live="polite"
      aria-label="Загрузка результатов анализа"
      className="space-y-4"
    >
      <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-zinc-700 shadow-2xs">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
        <span>Анализируем расшифровку и выделяем договоренности...</span>
      </div>

      <div className="animate-pulse rounded-2xl border border-stone-200/90 border-l-4 border-l-stone-300 bg-white p-6 shadow-sm">
        <div className="mb-4 h-5 w-40 rounded-md bg-stone-200" />
        <div className="space-y-2.5">
          <div className="h-4 w-full rounded bg-stone-100" />
          <div className="h-4 w-5/6 rounded bg-stone-100" />
        </div>
      </div>

      <div className="animate-pulse rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm">
        <div className="mb-4 h-5 w-32 rounded-md bg-stone-200" />
        <div className="space-y-3">
          <div className="h-12 w-full rounded-xl bg-stone-100" />
          <div className="h-12 w-full rounded-xl bg-stone-100" />
        </div>
      </div>
    </section>
  );
}