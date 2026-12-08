import type { InquiryStatus, InquiryType } from "@/types/database";

/** Тип заявки. `reserve` пишет корзина («Приобрести» → корзина → заявка), это не бронь. */
export const INQUIRY_TYPE_LABEL: Record<InquiryType, string> = {
  reserve: "Приобрести",
  buy: "Покупка",
  question: "Вопрос",
  offer: "Предложение",
  sell: "Продажа нам",
  sourcing: "Подбор",
  waitlist: "Лист ожидания",
};

export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  new: "Новая",
  in_progress: "В работе",
  won: "Сделка",
  lost: "Отказ",
};

export const INQUIRY_TYPES = Object.keys(INQUIRY_TYPE_LABEL) as InquiryType[];
export const INQUIRY_STATUSES = Object.keys(INQUIRY_STATUS_LABEL) as InquiryStatus[];

/** Значение из URL: только известный тип, иначе undefined (фильтр не применяется). */
export function parseInquiryType(v: unknown): InquiryType | undefined {
  return typeof v === "string" && Object.hasOwn(INQUIRY_TYPE_LABEL, v) ? (v as InquiryType) : undefined;
}

export function parseInquiryStatus(v: unknown): InquiryStatus | undefined {
  return typeof v === "string" && Object.hasOwn(INQUIRY_STATUS_LABEL, v) ? (v as InquiryStatus) : undefined;
}

/** Роль в профиле — по-русски (подпись в меню админки). */
export const ADMIN_ROLE_LABEL: Record<string, string> = {
  owner: "Владелец",
  manager: "Менеджер",
};

/**
 * Откуда пришла заявка (`inquiries.source` — id формы на сайте) — по-русски. Неизвестный id
 * (строка, записанная мимо сайта) не показываем.
 */
const INQUIRY_SOURCE_LABEL: Record<string, string> = {
  cart: "корзина",
  make_offer: "карточка предмета",
  media_request: "карточка предмета",
  waitlist: "карточка предмета",
  sell: "страница «Продать»",
  concierge: "страница «Подбор»",
};

export function inquirySourceLabel(source: string | null | undefined): string | null {
  return source && Object.hasOwn(INQUIRY_SOURCE_LABEL, source) ? INQUIRY_SOURCE_LABEL[source] : null;
}
