/** Мессенджеры галереи: из исходных данных владельца строим ссылки с готовым текстом. */
export type MessengerKind = "telegram" | "whatsapp" | "max";

/** null — канала нет. Заполняет владелец (CLAUDE.md §2.4: никаких выдуманных контактов). */
export type MessengerChannels = {
  /** Имя пользователя в Telegram, можно с @. Личный или бизнес-аккаунт: в канал написать нельзя. */
  telegram: string | null;
  /** Номер WhatsApp с кодом страны; скобки, пробелы, дефисы и + допустимы. */
  whatsapp: string | null;
  /** Полная ссылка на профиль в MAX: https://max.ru/… */
  max: string | null;
};

export type MessengerLink = { kind: MessengerKind; label: string; href: string };

export const MESSENGER_LABEL: Record<MessengerKind, string> = {
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  max: "MAX",
};

const TELEGRAM_NAME = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
const WHATSAPP_NUMBER = /^[1-9]\d{9,14}$/;

const withText = (base: string, text?: string) => (text ? `${base}?text=${encodeURIComponent(text)}` : base);

export function telegramHref(name: string | null | undefined, text?: string): string | null {
  const clean = (name ?? "").trim().replace(/^@/, "");
  return TELEGRAM_NAME.test(clean) ? withText(`https://t.me/${clean}`, text) : null;
}

export function whatsappHref(phone: string | null | undefined, text?: string): string | null {
  let digits = (phone ?? "").replace(/[\s()+-]/g, "");
  // Российский номер «8XXXXXXXXXX» — это 7XXXXXXXXXX; wa.me с 8 ведёт в никуда.
  if (/^8\d{10}$/.test(digits)) digits = `7${digits.slice(1)}`;
  return WHATSAPP_NUMBER.test(digits) ? withText(`https://wa.me/${digits}`, text) : null;
}

/** MAX не принимает текст в ссылке — только профиль. */
export function maxHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" && u.hostname === "max.ru" && u.pathname.length > 1 ? u.href : null;
  } catch {
    return null;
  }
}

/** Только заполненные и корректные каналы: Telegram → WhatsApp → MAX. */
export function messengerLinks(channels: MessengerChannels, text?: string): MessengerLink[] {
  const hrefs: [MessengerKind, string | null][] = [
    ["telegram", telegramHref(channels.telegram, text)],
    ["whatsapp", whatsappHref(channels.whatsapp, text)],
    ["max", maxHref(channels.max)],
  ];
  return hrefs.flatMap(([kind, href]) => (href ? [{ kind, label: MESSENGER_LABEL[kind], href }] : []));
}

/** Готовое сообщение о предмете: название и адрес страницы. */
export function itemMessage(title: string, url: string): string {
  return `Здравствуйте! Интересует предмет: ${title} — ${url}`;
}
