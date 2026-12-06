import "server-only";
import { logError } from "@/lib/logger";

/**
 * Единственное место, где решается «сбой БД или строки нет» (CLAUDE.md §8, «Сбой БД — не
 * «страницы нет»»). Сбой — исключение: ISR оставляет прошлую удачную страницу, сборка падает,
 * динамическая страница показывает app/error.tsx. «Нет строки» и пустой список — обычный ответ.
 * Без env до этих функций дело не доходит: запросы возвращают пустое значение раньше.
 */

/** Ответ supabase-js: `{ data, error }`. `code` — код PostgREST / Postgres, если есть. */
export interface QueryResult<T> {
  data: T | null;
  error: { code?: string; message?: string } | null;
}

/** Сбой запроса. В сообщении только scope и код — ни данных строк, ни фильтров, ни ПДн. */
export class QueryError extends Error {
  readonly scope: string;
  readonly code?: string;

  constructor(scope: string, code?: string, cause?: unknown) {
    super(code ? `${scope}: ${code}` : `${scope}: query failed`, { cause });
    this.name = "QueryError";
    this.scope = scope;
    this.code = code;
  }
}

function fail(scope: string, code: string | undefined, cause: unknown): never {
  const error = new QueryError(scope, code, cause);
  logError(error, { scope, code });
  throw error;
}

function codeOf(error: QueryResult<unknown>["error"]): string | undefined {
  return error?.code || undefined;
}

/** Списки и RPC: данные или исключение. `data === null` без ошибки — тоже сбой. */
export function must<T>(scope: string, result: QueryResult<T>): T {
  if (result.error) fail(scope, codeOf(result.error), result.error);
  if (result.data === null) fail(scope, undefined, new Error("no data"));
  return result.data;
}

/** Одна строка (`.maybeSingle()`): строка, `null` если её нет, исключение при любой ошибке. */
export function mustMaybe<T>(scope: string, result: QueryResult<T>): T | null {
  if (result.error) fail(scope, codeOf(result.error), result.error);
  return result.data ?? null;
}

/** Один запрос PostgREST отдаёт не больше 1000 строк (`max_rows`) — длинные списки читаем пачками. */
const PAGE_SIZE = 1000;

/** Предел списков для sitemap и generateStaticParams — лимит протокола sitemap. */
export const SITEMAP_ROW_LIMIT = 50_000;

/**
 * Весь список постранично: `page(from, to)` — запрос в устойчивом порядке с `.range(from, to)`.
 * Читает до неполной страницы. Ошибка любой страницы или выход за `max` — исключение:
 * лучше отказ, чем молча усечённый список (sitemap, выгрузки CSV).
 */
export async function fetchAllRows<T>(
  scope: string,
  page: (from: number, to: number) => PromiseLike<QueryResult<unknown>>,
  max = 20000,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += PAGE_SIZE) {
    const batch = must(scope, await page(from, Math.min(from + PAGE_SIZE, max) - 1)) as T[];
    out.push(...batch);
    if (batch.length < PAGE_SIZE) return out;
  }
  return fail(scope, "ROW_LIMIT", new Error(`more than ${max} rows`));
}
