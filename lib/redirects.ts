import { env } from "@/lib/env";
import { logError } from "@/lib/logger";

/** Страницы, адрес которых может устареть: смена slug или уход предмета в архив. */
export const REDIRECTABLE = /^\/(item|category|era|maker|journal)\/[^/]+\/?$/;

const TTL_MS = 5 * 60_000;
/** После ошибки не долбим Supabase на каждом запросе — повтор через минуту. */
const RETRY_MS = 60_000;
/** Прокси стоит на пути каждого запроса к странице: зависший Supabase не должен её держать. */
const FETCH_TIMEOUT_MS = 1500;

type Row = { old_path: string; new_path: string };
export type RedirectMap = ReadonlyMap<string, string>;

export function lookupRedirect(map: RedirectMap, pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const target = map.get(path);
  return target && target !== path ? target : null;
}

export function createRedirectCache(fetchRows: () => Promise<Row[]>, ttlMs = TTL_MS) {
  let cached: { at: number; map: RedirectMap } | null = null;
  let inflight: Promise<RedirectMap> | null = null;

  async function refresh(now: number): Promise<RedirectMap> {
    try {
      const rows = await fetchRows();
      cached = { at: now, map: new Map(rows.map((r) => [r.old_path, r.new_path])) };
    } catch {
      // Текст ошибки не пишем: код ответа не нужен, а в сообщении бывают адреса и ключи.
      logError("Карта редиректов не загрузилась, оставлен прошлый снимок", { scope: "redirects", code: null });
      // Supabase недоступен: сайт важнее редиректов — отдаём прошлый снимок.
      cached = { at: now - ttlMs + Math.min(RETRY_MS, ttlMs), map: cached?.map ?? new Map() };
    }
    return cached.map;
  }

  return function get(now: number = Date.now()): Promise<RedirectMap> {
    if (cached && now - cached.at < ttlMs) return Promise.resolve(cached.map);
    // Параллельные запросы на истёкшем кэше ждут один общий fetch.
    inflight ??= refresh(now).finally(() => {
      inflight = null;
    });
    return inflight;
  };
}

async function fetchSlugRedirects(): Promise<Row[]> {
  const res = await fetch(`${env.supabaseUrl}/rest/v1/slug_redirects?select=old_path,new_path`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseAnonKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`slug_redirects: ${res.status}`);
  return (await res.json()) as Row[];
}

const getRedirects = createRedirectCache(fetchSlugRedirects);

export async function findRedirect(pathname: string): Promise<string | null> {
  return lookupRedirect(await getRedirects(), pathname);
}
