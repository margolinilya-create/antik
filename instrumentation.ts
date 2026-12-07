import type { Instrumentation } from "next";

/**
 * Next.js instrumentation — central server-error capture hook. This is the
 * seam where an external monitor (e.g. Sentry) would be wired.
 *
 * В журнал — шаблон маршрута (`/(admin)/admin/items/[id]/edit`), а не адрес запроса: в адресе бывают
 * id и параметры (CLAUDE.md §9). `QueryError` здесь не пишется второй раз: упавший запрос уже записан
 * в `lib/queries/result.ts` (scope и код). React может отдать сюда не сам объект, а копию — узнаём её
 * по имени.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if ((error as { name?: unknown } | null)?.name === "QueryError") return;
  const { logError } = await import("@/lib/logger");
  logError(error, {
    route: context?.routePath,
    routeType: context?.routeType,
    method: request?.method,
  });
};
