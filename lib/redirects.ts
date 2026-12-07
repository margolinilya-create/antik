import { env } from "@/lib/env";
import { logError } from "@/lib/logger";

/** Страницы, адрес которых может устареть: смена slug или уход предмета в архив. */
export const REDIRECTABLE = /^\/(item|category|era|maker|journal)\/[^/]+\/?$/;

/**
 * Куда можно вести 308: страница со slug по общему правилу (SLUG_PATTERN в lib/validation/slug.ts)
 * или ровно /catalog, /journal — как CHECK slug_redirects_new_path_check в БД (0029). Защита в
 * глубину от open redirect (QA D-02): строку с «/\evil», табом или «//evil» парсер URL превращал
 * в чужой хост. Шаблон и лимит не импортируются из lib/validation/slug.ts, чтобы прокси не тянул
 * zod; совпадение с ним и с миграцией держит tests/unit/db-rules-sync.test.ts.
 */
export const REDIRECT_TARGET =
  /^\/(?:(?:item|category|era|maker|journal)\/[a-z0-9]+(?:-[a-z0-9]+)*|catalog|journal)$/;
const TARGET_SLUG_MAX = 100;

export function isSafeRedirectTarget(target: unknown): target is string {
  if (typeof target !== "string" || !REDIRECT_TARGET.test(target)) return false;
  return target.length - target.lastIndexOf("/") - 1 <= TARGET_SLUG_MAX;
}

/**
 * Адрес 308: цель из белого списка, собранная от origin самого запроса, с его query (utm и т. п.).
 * Не та цель или после разбора URL получился другой хост или путь — null, редиректа нет.
 */
export function redirectLocation(target: string, current: { origin: string; search: string }): URL | null {
  if (!isSafeRedirectTarget(target)) return null;
  const url = new URL(target, current.origin);
  if (url.origin !== current.origin || url.pathname !== target) return null;
  url.search = current.search;
  return url;
}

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
      const safe = rows.filter((r) => isSafeRedirectTarget(r.new_path));
      if (safe.length < rows.length) {
        // Адрес не пишем: в нём и есть недопустимая цель. Строку правит владелец в БД.
        logError("Редирект с недопустимой целью пропущен", { scope: "redirects", code: null });
      }
      cached = { at: now, map: new Map(safe.map((r) => [r.old_path, r.new_path])) };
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
