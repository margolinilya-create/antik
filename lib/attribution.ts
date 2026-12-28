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
  visit_yclid?: string;
  visit_at?: string;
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
  // Наличие метки не подтверждает оплаченный клик или конверсию.
  if (str(a.yclid) || str(a.gclid)) {
    const tags = [str(a.yclid) && "yclid", str(a.gclid) && "gclid"].filter(Boolean);
    return `Метки ${tags.join(", ")} → ${str(a.landing) ?? "/"}`;
  }
  return `${str(a.ref) ?? "прямой заход"} → ${str(a.landing) ?? "/"}`;
}

/**
 * Контекст одного документа витрины. Только исходные рекламные параметры,
 * никогда не данные из 90-дневной cookie. Не объединяем разные кампании.
 */
export function metricaEntryTags(entry: URL): string {
  if (entry.searchParams.has("ysclid") || entry.searchParams.has("_openstat")) return "";
  const tags = new URLSearchParams();
  for (const k of KEYS) {
    if (k === "gclid") continue;
    const values = entry.searchParams.getAll(k);
    if (values.length > 1) return "";
    const v = values[0];
    if (v && v.length <= 200 && isJsonbSafe(v)) tags.set(k, v);
  }
  return tags.toString();
}

/** Только первый просмотр, без подмены текущего пути и без нового события. */
export function metricaFirstUrl(current: URL, tags: string): string | undefined {
  if (!tags || KEYS.some((key) => current.searchParams.has(key)) ||
      current.searchParams.has("ysclid") || current.searchParams.has("_openstat")) return;
  const url = new URL(current.href);
  new URLSearchParams(tags).forEach((value, key) => url.searchParams.set(key, value));
  return url.href;
}

export const VISIT_MS = 30 * 60_000;

export function freshVisit(click: string | undefined, at: number, now: number): boolean {
  return typeof click === "string" && /^[1-9]\d{0,19}$/.test(click)
    && now >= at && now - at < VISIT_MS;
}

/** Клик текущего документа, отдельно от первого источника. Смешанные каналы пропускаем. */
export function paidVisit(url: URL, at: number, now: number) {
  const params = url.searchParams;
  const click = params.get("yclid") ?? undefined;
  if (!click || !freshVisit(click, at, now) || !metricaEntryTags(url)
      || params.has("gclid") || params.has("ysclid") || params.has("_openstat")
      || params.get("utm_source") !== "yandex" || params.get("utm_medium") !== "cpc"
      || params.get("utm_campaign") !== "search_items") return null;
  return { visit_yclid: click, visit_at: new Date(at).toISOString() };
}

/** Поля из формы не определяют источник первого перехода и не могут заблокировать заявку. */
export function withVisit(entry: Attribution | null, form: FormData, now: number): Attribution | null {
  if (!entry) return null;
  const click = form.get("visit_yclid");
  const stamp = form.get("visit_at");
  if (typeof click !== "string" || typeof stamp !== "string" || stamp.length !== 24) return entry;
  const at = Date.parse(stamp);
  if (!freshVisit(click, at, now) || new Date(at).toISOString() !== stamp) return entry;
  const result = { ...entry, visit_yclid: click, visit_at: stamp };
  return new TextEncoder().encode(JSON.stringify(result)).length <= 1800 ? result : entry;
}
