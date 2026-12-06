import "server-only";
import { cookies } from "next/headers";
import { ATTRIBUTION_COOKIE, parseAttributionCookie, type Attribution } from "@/lib/attribution";

export async function readAttribution(): Promise<Attribution | null> {
  return parseAttributionCookie((await cookies()).get(ATTRIBUTION_COOKIE)?.value);
}

/**
 * Атрибуция не должна блокировать заявку: если вставка с ней упала, повторяем один раз без ключа
 * (это же закрывает деплой, где колонки ещё нет). Без атрибуции — одна попытка.
 */
export async function insertWithAttribution<R extends { error: unknown }>(
  insert: (row: Record<string, unknown>) => PromiseLike<R>,
  row: Record<string, unknown>,
  attribution: Attribution | null,
): Promise<R> {
  if (!attribution) return insert(row);
  const first = await insert({ ...row, attribution });
  if (!first.error) return first;
  return insert(row);
}
