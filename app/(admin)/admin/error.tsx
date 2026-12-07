"use client";

/**
 * Экран ошибки админки: чтение из БД упало (`QueryError`, CLAUDE.md §8, §10). Граница стоит под
 * `admin/layout.tsx`, поэтому меню админки остаётся на месте. Ни сообщения ошибки, ни digest не
 * показываем: сбой уже записан на сервере (scope и код). `retry()` перезапрашивает сегмент с
 * сервера (router.refresh) — `reset()` лишь перерисовал бы ту же ошибку.
 */
export default function AdminError({ retry }: { error: unknown; retry: () => void; reset?: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-lg border border-red-200 bg-white p-6">
      <h1 className="text-lg font-semibold text-stone-900">Не удалось загрузить данные</h1>
      <p className="mt-2 text-sm text-stone-600">
        Сервер базы данных не ответил. Данные не потеряны — попробуйте ещё раз.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
      >
        Повторить
      </button>
    </div>
  );
}
