import { z } from "zod";

export const ATTRIBUTION_COOKIE = "reliqua_ft";
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "yclid", "gclid"] as const;
const MAX_BYTES = 1800; // запас под RLS-лимит 2048 (octet_length(attribution::text))

/** Строка без U+0000 и одиночных суррогатов: иначе jsonb в Postgres её отвергнет. */
function isJsonbSafe(v: string): boolean {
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

const s = z.string().max(200).refine(isJsonbSafe, "unsafe string").optional();

export const attributionSchema = z
  .object({
    utm_source: s, utm_medium: s, utm_campaign: s, utm_content: s, utm_term: s,
    yclid: s, gclid: s, ref: s, landing: s,
    ts: z.string().max(40).refine(isJsonbSafe, "unsafe string"),
  })
  .refine((o) => new TextEncoder().encode(JSON.stringify(o)).length <= MAX_BYTES, "too large");
export type Attribution = z.infer<typeof attributionSchema>;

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

function parseJson(raw: string): unknown {
  // Next `cookies()` уже декодирует значение; из сырого заголовка оно приходит закодированным.
  try {
    return JSON.parse(raw);
  } catch {
    return JSON.parse(decodeURIComponent(raw));
  }
}

export function parseAttributionCookie(raw: string | undefined): Attribution | null {
  if (!raw) return null;
  try {
    const r = attributionSchema.safeParse(parseJson(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function describeAttribution(a: Attribution | null): string | null {
  if (!a) return null;
  const utm = [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean);
  if (utm.length) return utm.join(" / ");
  return `${a.ref ?? "прямой заход"} → ${a.landing ?? "/"}`;
}
