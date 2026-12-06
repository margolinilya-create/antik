import { AdminAccessError } from "@/lib/supabase/auth";

/** Route handler админки: отказ без тела с ПДн и без кеша. Чужие ошибки — дальше (500). */
export function accessDeniedResponse(e: unknown): Response {
  if (!(e instanceof AdminAccessError)) throw e;
  const ownerOnly = e.reason === "owner-only";
  return new Response(ownerOnly ? "Только для владельца" : "Нет доступа", {
    status: ownerOnly ? 403 : 401,
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}
