import "server-only";
import { cookies } from "next/headers";
import { ATTRIBUTION_COOKIE, type Attribution } from "@/lib/attribution";
import { parseAttributionCookie } from "@/lib/attribution-schema";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";

export async function readAttribution(): Promise<Attribution | null> {
  return parseAttributionCookie((await cookies()).get(ATTRIBUTION_COOKIE)?.value);
}

/** Что знает вставка о себе: чьё имя в журнале и какой отказ не считать сбоем. */
export interface InsertLogOptions {
  /** Имя действия заявки — единственное, что попадает в журнал рядом с кодом ошибки. */
  scope: string;
  /** Ожидаемый отказ (например, повторная подписка): не сбой, в журнал не пишется. */
  isExpected?: (error: unknown) => boolean;
}

/**
 * Атрибуция не должна блокировать заявку: если вставка с ней упала, повторяем один раз без ключа
 * (это же закрывает деплой, где колонки ещё нет). Без атрибуции — одна попытка.
 *
 * Все действия заявок вставляют только через эту функцию, поэтому отказ вставки пишется в журнал
 * здесь, один раз на заявку: `scope` обязателен и в журнал уходит только он и код ошибки
 * (`lib/log-code.ts`). Если повтор без атрибуции прошёл, в журнале остаётся причина первого отказа —
 * иначе тихий повтор прятал бы, что атрибуция не сохраняется (нет колонки, отказ RLS).
 */
export async function insertWithAttribution<R extends { error: unknown }>(
  insert: (row: Record<string, unknown>) => PromiseLike<R>,
  row: Record<string, unknown>,
  attribution: Attribution | null,
  log: InsertLogOptions,
): Promise<R> {
  const reportable = (error: unknown) => Boolean(error) && !log.isExpected?.(error);

  if (!attribution) {
    const result = await insert(row);
    if (reportable(result.error)) {
      logError("Вставка заявки отклонена", { scope: log.scope, code: errorCode(result.error) });
    }
    return result;
  }
  const first = await insert({ ...row, attribution });
  if (!first.error || log.isExpected?.(first.error)) return first;
  const retry = await insert(row);
  if (retry.error) {
    if (reportable(retry.error)) {
      logError("Вставка заявки отклонена", { scope: log.scope, code: errorCode(retry.error) });
    }
  } else if (reportable(first.error)) {
    logError("Вставка заявки с атрибуцией отклонена, сохранена без неё", {
      scope: log.scope,
      code: errorCode(first.error),
    });
  }
  return retry;
}
