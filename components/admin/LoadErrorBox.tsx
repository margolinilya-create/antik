/**
 * «Не удалось загрузить данные»: сбой чтения из БД (`admin/error.tsx`) или проверки доступа
 * (layout админки). Ни текста ошибки, ни digest — сбой уже в журнале (scope и код).
 */
export function LoadErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-lg border border-red-200 bg-white p-6">
      <h1 className="text-lg font-semibold text-stone-900">Не удалось загрузить данные</h1>
      <p className="mt-2 text-sm text-stone-600">
        Сервер базы данных не ответил. Данные не потеряны — попробуйте ещё раз.
      </p>
      {children}
    </div>
  );
}
