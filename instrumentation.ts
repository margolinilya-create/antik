import type { Instrumentation } from "next";

/**
 * В журнал — шаблон маршрута (`/(admin)/admin/items/[id]/edit`), а не адрес запроса: в адресе бывают
 * id и параметры (CLAUDE.md §9). `QueryError` здесь не пишется второй раз: упавший запрос уже записан
 * в `lib/queries/result.ts` (scope и код). React может отдать сюда не сам объект, а копию — узнаём её
 * по имени.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if ((error as { name?: unknown } | null)?.name === "QueryError") return;
  const { logError } = await import("@/lib/logger");
  // Сообщение и стек исключения могут содержать значения полей формы.
  logError("Ошибка запроса Next.js", {
    route: context?.routePath,
    routeType: context?.routeType,
    method: request?.method,
  });
};
