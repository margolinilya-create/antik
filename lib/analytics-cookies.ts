/**
 * Идентификаторы счётчиков в браузере. Отзыв согласия по 152-ФЗ — это прекращение
 * обработки: без «Принять все» скрипты Метрики и GA не загружаются, но их куки и
 * ключи с прошлых визитов остались бы. Здесь их стираем.
 *
 * Чужое не трогаем: выбор `antik-cookie-consent`, сессию, корзину. Новых ключей не
 * заводим.
 */

/**
 * Куки счётчиков. Метрика: `_ym_uid`, `_ym_d`, `_ym_isad`, `_ym_visorc` и другие `_ym*`.
 * GA: `_ga`, `_ga_<ID>`, `_gid`, `_gat*`; тот же gtag.js при связке с Google Ads
 * ставит `_gac_*` и `_gcl_*`.
 */
const COUNTER_COOKIE = /^(?:_ym|_ga$|_ga_|_gid$|_gat|_gac_|_gcl_)/;

/** Ключи Метрики в localStorage: `_ym_uid`, `_ym<счётчик>_lsid`, `_ym_retryReqs`… */
const COUNTER_KEY_PREFIX = "_ym";

/**
 * Домены, с которыми могла быть поставлена кука: сам хост и каждый его суффикс с
 * точкой (`www.reliqua.ru` → `www.reliqua.ru`, `reliqua.ru`). Счётчики ставят куки на
 * зарегистрированный домен (`Domain=.reliqua.ru`, с www — тоже), а удаляется кука
 * только с тем же `Domain` и `Path`. Публичный суффикс браузер отвергнет — безвредно.
 */
function cookieDomains(hostname: string): string[] {
  const labels = hostname.split(".");
  return labels.slice(0, -1).map((_, i) => labels.slice(i).join("."));
}

/**
 * Стереть куки и ключи localStorage Метрики и GA. Где их нет (не боевой хост) — no-op.
 * Недоступные куки или хранилище (песочница, запрет) молча пропускаем: страница важнее.
 */
export function clearAnalyticsCookies(): void {
  try {
    const names = new Set(document.cookie.split(";").map((c) => c.split("=")[0].trim()));
    const domains = cookieDomains(location.hostname);
    for (const name of names) {
      if (!COUNTER_COOKIE.test(name)) continue;
      const expired = `${name}=; Path=/; Max-Age=0`;
      document.cookie = expired; // host-only
      for (const domain of domains) document.cookie = `${expired}; Domain=${domain}`;
    }
  } catch {
    /* куки недоступны */
  }
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) if (key?.startsWith(COUNTER_KEY_PREFIX)) localStorage.removeItem(key);
  } catch {
    /* хранилище закрыто */
  }
}
