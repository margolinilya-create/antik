/**
 * First-touch атрибуция: общий код клиента (AttributionCapture) и сервера.
 * Без zod — модуль попадает в клиентский бандл каждой страницы витрины.
 * Схемы разбора (кука, строка из БД) — в lib/attribution-schema.ts, только сервер.
 */
export const ATTRIBUTION_COOKIE = "reliqua_ft";
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "yclid", "gclid"] as const;

/** Метки, домен реферера, страница входа и время первого визита. Все значения — строки. */
export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  yclid?: string;
  gclid?: string;
  ref?: string;
  landing?: string;
  ts?: string;
};

/** Строка без U+0000 и одиночных суррогатов: иначе jsonb в Postgres её отвергнет. */
export function isJsonbSafe(v: string): boolean {
  for (let i = 0; i < v.length; i++) {
    const c = v.charCodeAt(i);
    if (c === 0) return false;
    if (c >= 0xd800 && c <= 0xdbff) {
      const n = v.charCodeAt(i + 1);
      if (!(n >= 0xdc00 && n <= 0xdfff)) return false;
      i++;
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      return false;
    }
  }
  return true;
}

/** Обрезка до 200 единиц UTF-16 без разрыва суррогатной пары; значение с U+0000 отбрасывается. */
function clip(v: string): string | null {
  if (v.includes("\u0000")) return null;
  let r = v.slice(0, 200);
  const last = r.charCodeAt(r.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) r = r.slice(0, -1);
  return isJsonbSafe(r) ? r : null;
}

export function buildAttribution(url: URL, referrer: string, now: Date): Attribution {
  const a: Attribution = { landing: clip(url.pathname) ?? "/", ts: now.toISOString() };
  for (const k of KEYS) {
    const v = url.searchParams.get(k);
    const c = v ? clip(v) : null;
    if (c) a[k] = c;
  }
  try {
    const host = referrer ? new URL(referrer).hostname : "";
    const ref = host && host !== url.hostname ? clip(host) : null;
    if (ref) a.ref = ref;
  } catch {
    /* битый referrer — без него */
  }
  return a;
}

/** Только непустые строки: значение могли записать мимо сайта, напрямую через API. */
const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

export function describeAttribution(a: Attribution | null): string | null {
  if (!a || typeof a !== "object") return null;
  const utm = [a.utm_source, a.utm_medium, a.utm_campaign].map(str).filter((v) => v !== null);
  if (utm.length) return utm.join(" / ");
  return `${str(a.ref) ?? "прямой заход"} → ${str(a.landing) ?? "/"}`;
}
