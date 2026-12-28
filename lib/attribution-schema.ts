import "server-only";
import { z } from "zod";
import { isJsonbSafe, type Attribution } from "@/lib/attribution";

/**
 * Разбор атрибуции на сервере (zod сюда, а не в lib/attribution.ts: тот модуль
 * грузится в клиентский бандл витрины).
 */

const MAX_BYTES = 1800; // запас под RLS-лимит 2048 (octet_length(attribution::text))

const s = z.string().max(200).refine(isJsonbSafe, "unsafe string").optional();

/** Кука first-touch — строго: длина, строки, безопасные для jsonb, размер под лимит RLS. */
export const attributionSchema = z
  .object({
    utm_source: s, utm_medium: s, utm_campaign: s, utm_content: s, utm_term: s,
    yclid: s, gclid: s, ref: s, landing: s,
    ts: z.string().max(40).refine(isJsonbSafe, "unsafe string"),
  })
  .refine((o) => new TextEncoder().encode(JSON.stringify(o)).length <= MAX_BYTES, "too large");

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

const str = z.string().optional();

/**
 * Атрибуция из БД для инбокса — мягко: любые строки (размер уже проверила RLS),
 * ts необязателен, лишние ключи отбрасываются. Что-то иное мог записать аноним
 * напрямую через API — тогда null, а не падение страницы.
 */
const storedAttributionSchema = z.object({
  utm_source: str, utm_medium: str, utm_campaign: str, utm_content: str, utm_term: str,
  yclid: str, gclid: str, ref: str, landing: str, ts: str,
  visit_yclid: str, visit_at: str,
});

export function parseStoredAttribution(v: unknown): Attribution | null {
  const r = storedAttributionSchema.safeParse(v);
  return r.success ? r.data : null;
}
