import { z } from "zod";

export const ATTRIBUTION_COOKIE = "reliqua_ft";
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "yclid", "gclid"] as const;
const s = z.string().max(200).optional();

export const attributionSchema = z.object({
  utm_source: s, utm_medium: s, utm_campaign: s, utm_content: s, utm_term: s,
  yclid: s, gclid: s, ref: s, landing: s, ts: z.string().max(40),
});
export type Attribution = z.infer<typeof attributionSchema>;

export function buildAttribution(url: URL, referrer: string, now: Date): Attribution {
  const a: Attribution = { landing: url.pathname.slice(0, 200), ts: now.toISOString() };
  for (const k of KEYS) {
    const v = url.searchParams.get(k);
    if (v) a[k] = v.slice(0, 200);
  }
  try {
    const host = referrer ? new URL(referrer).hostname : "";
    if (host && host !== url.hostname) a.ref = host.slice(0, 200);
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
