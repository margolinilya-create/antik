import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Предел одного запроса витрины к Supabase. Зависшая БД — такой же сбой, как упавшая:
 * запрос обрывается ошибкой, а не держит рендер, пока платформа не убьёт функцию.
 */
export const STATIC_QUERY_TIMEOUT_MS = 8000;

/**
 * `fetch` с таймаутом; отмена со стороны вызывающего тоже действует. Сработавший таймаут
 * приходит как `AbortError`: postgrest-js повторяет GET после сетевой ошибки (до 3 раз с паузами),
 * но не после отмены — иначе зависшая БД держала бы рендер около 39 с вместо 8.
 */
const fetchWithTimeout: typeof fetch = async (input, init) => {
  const timeout = AbortSignal.timeout(STATIC_QUERY_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    if (timeout.aborted) {
      throw new DOMException(`Supabase request timed out after ${STATIC_QUERY_TIMEOUT_MS} ms`, "AbortError");
    }
    throw error;
  }
};

/**
 * Cookieless anon client for PUBLIC reads (catalog, item, taxonomy). Because it
 * never touches `cookies()`, storefront pages stay statically generated / ISR
 * and `generateStaticParams` can call these queries at build time. RLS still
 * restricts results to publicly-visible rows.
 */
export function createStaticClient() {
  return createSupabaseClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });
}
