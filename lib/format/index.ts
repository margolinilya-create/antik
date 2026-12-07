import type { Currency, ConditionGrade, ItemStatus } from "@/types/database";

const currencyLocale: Record<Currency, string> = {
  RUB: "ru-RU",
  USD: "en-US",
  EUR: "de-DE",
};

/** "85 000 ₽" / "Цена по запросу". */
export function formatPrice(
  price: number | null,
  currency: Currency = "RUB",
  onRequest = false,
): string {
  if (onRequest || price == null) return "Цена по запросу";
  return new Intl.NumberFormat(currencyLocale[currency], {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Dimensions in mm -> "52 × 30 × 18 см" (converted to cm).
 * Order is длина × ширина × высота × глубина; only filled values appear.
 * Буквенные префиксы не используются — диаметр помечен знаком ⌀, иначе
 * одинокое число было бы неоднозначным.
 */
export function formatDimensions(d: {
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  depth_mm?: number | null;
  diameter_mm?: number | null;
}): string | null {
  const cm = (mm: number) => (mm / 10).toLocaleString("ru-RU");
  const parts = [d.length_mm, d.width_mm, d.height_mm, d.depth_mm]
    .filter((mm): mm is number => Boolean(mm))
    .map(cm);
  if (d.diameter_mm) parts.push(`⌀ ${cm(d.diameter_mm)}`);
  if (parts.length === 0) return null;
  return `${parts.join(" × ")} см`;
}

/** Вес: до килограмма — в граммах, дальше — в килограммах с запятой: «850 г», «1,234 кг». */
export function formatWeight(g: number | null | undefined): string | null {
  if (!g || g <= 0) return null;
  if (g < 1000) return `${g.toLocaleString("ru-RU")} г`;
  return `${(g / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 3 })} кг`;
}

const ITEM_FORMS = { one: "предмет", few: "предмета", many: "предметов", other: "предметов" } as const;

/** «1 предмет», «2 предмета», «5 предметов» — по правилам русского (Intl.PluralRules). */
export function formatItemCount(n: number): string {
  const rule = new Intl.PluralRules("ru-RU").select(n) as keyof typeof ITEM_FORMS;
  return `${n} ${ITEM_FORMS[rule] ?? ITEM_FORMS.many}`;
}

const MARK_FORMS = { one: "марка", few: "марки", many: "марок", other: "марок" } as const;

/** «1 марка», «2 марки», «5 марок» — справочник марок в админке. */
export function formatMarkCount(n: number): string {
  const rule = new Intl.PluralRules("ru-RU").select(n) as keyof typeof MARK_FORMS;
  return `${n} ${MARK_FORMS[rule] ?? MARK_FORMS.many}`;
}

/**
 * «Датировка» — одна строка вместо пары «Эпоха» / «Год создания».
 * Год точнее, поэтому он в приоритете; эпоха — запасной вариант.
 */
export function formatDating(d: {
  year_made_text?: string | null;
  era?: { name_ru: string } | null;
}): string | null {
  return d.year_made_text?.trim() || d.era?.name_ru || null;
}

export const conditionLabel: Record<ConditionGrade, string> = {
  mint: "Идеальное",
  excellent: "Отличное",
  good: "Хорошее",
  fair: "Удовлетворительное",
  restored: "Реставрировано",
  as_is: "Как есть",
};

export const statusLabel: Record<ItemStatus, string> = {
  draft: "Черновик",
  in_stock: "В наличии",
  reserved: "В резерве",
  sold: "Продано",
  archived: "В архиве",
};

/** Дата записи из БД (UTC) по московскому времени: "7 декабря 2026" в админке, а не дата по часовому поясу сервера. */
export function formatDateMsk(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" });
}

/** Дата и время записи из БД по московскому времени. */
export function formatDateTimeMsk(iso: string | Date): string {
  return new Date(iso).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" });
}
