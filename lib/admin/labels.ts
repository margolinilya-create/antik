import type { InquiryStatus, InquiryType } from "@/types/database";

export const INQUIRY_TYPE_LABEL: Record<InquiryType, string> = {
  reserve: "Бронь",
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
