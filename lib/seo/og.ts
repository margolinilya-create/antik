import type { ItemStatus } from "@/types/database";

/**
 * Строка статуса на OG-картинке предмета. Цены нет никогда: все цены «по запросу»
 * (CLAUDE.md §5, миграция 0020), картинка не должна стать каналом утечки.
 */
export function ogStatusLine(status: ItemStatus | null | undefined): string | null {
  switch (status) {
    case "in_stock":
      return "В наличии";
    case "reserved":
      return "В резерве";
    case "sold":
      return "Продано";
    default:
      return null;
  }
}

/**
 * Адрес обложки для OG-картинки предмета или null. `next/og` (с 16.4) не грузит картинки с
 * локальных и внутренних адресов (защита от SSRF) и при этом роняет весь ответ, а не одну
 * картинку. На витрине Storage — публичный домен Supabase; локально и в CI он на 127.0.0.1 —
 * там карточка рисуется без фото, как и раньше, когда фото локально не было.
 */
export function ogCoverSrc(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return null;
  // IPv6-литерал ([::1] и т. п.): публичному Storage не нужен.
  if (host.startsWith("[")) return null;
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b, c] = v4.slice(1).map(Number);
    const internal =
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224;
    if (internal) return null;
  }
  return url;
}
