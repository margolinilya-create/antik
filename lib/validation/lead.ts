import { z } from "zod";
import { LEAD_LIMITS, isLeadField, type LeadField } from "@/lib/lead-form";

/**
 * Проверка публичных форм заявок и подписки (CLAUDE.md §9). Правила не мягче insert-политик БД
 * (0029: непустое имя, хотя бы один контакт, почта вида x@y.z, сумма предложения > 0 в numeric(12,2)),
 * чтобы правильно заполненная форма не упиралась в отказ 42501. Все тексты ошибок — по-русски.
 */

/** C0-символы, кроме табуляции и перевода строки (`\r` тоже: CRLF из textarea станет LF). NUL БД не примет. */
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F]/g;

export function stripControlChars(s: string): string {
  return s.replace(CONTROL_CHARS, "");
}

/** Значение поля формы → строка без управляющих символов; не строка (нет поля, файл, мусор) → "". */
function formText(v: unknown): string {
  return typeof v === "string" ? stripControlChars(v) : "";
}

const tooLong = (label: string, max: number) => `${label}: не длиннее ${max} символов`;

/** Необязательное текстовое поле: обрезка, лимит, пусто → undefined (в БД — null, а не ""). */
function optional(label: string, max: number) {
  return z.preprocess(
    formText,
    z
      .string()
      .trim()
      .max(max, tooLong(label, max))
      .transform((v) => (v === "" ? undefined : v)),
  );
}

const customerName = z.preprocess(
  formText,
  z
    .string()
    .trim()
    .min(2, "Укажите имя")
    .max(LEAD_LIMITS.customer_name, tooLong("Имя", LEAD_LIMITS.customer_name)),
);

/** Телефон: цифры, пробелы и + - ( ); от 7 до 20 цифр (B-07). Хранится как введён, без пробелов по краям. */
export const PHONE_DIGITS = { min: 7, max: 20 } as const;
const phone = z.preprocess(
  formText,
  z
    .string()
    .trim()
    .max(LEAD_LIMITS.phone, tooLong("Телефон", LEAD_LIMITS.phone))
    .regex(/^[\d\s()+-]*$/, "Телефон: только цифры, пробелы и знаки + - ( )")
    .refine((v) => {
      if (v === "") return true;
      const digits = v.replace(/\D/g, "").length;
      return digits >= PHONE_DIGITS.min && digits <= PHONE_DIGITS.max;
    }, `Телефон: от ${PHONE_DIGITS.min} до ${PHONE_DIGITS.max} цифр`)
    .transform((v) => (v === "" ? undefined : v)),
);

/** Почта: форма Zod (строже правила БД `x@y.z`), лимит 254. */
const email = z.preprocess(
  formText,
  z
    .string()
    .trim()
    .max(LEAD_LIMITS.email, tooLong("Email", LEAD_LIMITS.email))
    .refine((v) => v === "" || z.email().safeParse(v).success, "Некорректный email")
    .transform((v) => (v === "" ? undefined : v)),
);

const contactFields = {
  customer_name: customerName,
  phone,
  email,
  telegram: optional("Telegram", LEAD_LIMITS.telegram),
  message_ru: optional("Сообщение", LEAD_LIMITS.message_ru),
};

type ContactData = { phone?: string; email?: string; telegram?: string };
const hasContact = (d: ContactData) => Boolean(d.phone || d.email || d.telegram);

/** Заявки карточки предмета и страниц «Продать» и «Подбор». */
export const contactSchema = z.object(contactFields).refine(hasContact, {
  message: "Укажите хотя бы один контакт",
  path: ["phone"],
});

/** Те же поля и проверка контакта для корзины (`lib/validation/inquiry.ts`) — там свой текст про контакт. */
export const leadContactFields = contactFields;
export { hasContact };

/** Поля контакта из FormData — как есть: очистку и проверку делает схема. */
export function contactInput(formData: FormData): Record<keyof typeof contactFields, FormDataEntryValue | null> {
  return {
    customer_name: formData.get("customer_name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    telegram: formData.get("telegram"),
    message_ru: formData.get("message_ru"),
  };
}

/** Первая ошибка проверки и её поле — для `role="alert"` и `aria-describedby` у поля. */
export function leadIssue(error: z.ZodError): { error: string; field?: LeadField } {
  const issue = error.issues[0];
  const key = issue?.path[0];
  return {
    error: issue?.message ?? "Проверьте поля формы",
    ...(isLeadField(key) ? { field: key } : {}),
  };
}

/** Предложение цены: numeric(12,2) — не больше 9 999 999 999 и не меньше копейки (D-07). */
export const OFFER_MAX = 9_999_999_999;

/**
 * Сумма по-русски: пробелы / NBSP / ₽ — шум; «1 000,50» (запятая — дробная часть) и
 * «1.000.000» (точки — разряды). Не разобрать — NaN.
 */
export function parseRubAmount(raw: string): number {
  let s = raw.replace(/[^\d.,]/g, "");
  if (s.includes(",") && s.includes(".")) {
    // Оба разделителя: дробная часть — после последнего.
    s =
      s.lastIndexOf(",") > s.lastIndexOf(".")
        ? s.replace(/\./g, "").replace(",", ".")
        : s.replace(/,/g, "");
  } else if (s.includes(",")) {
    const parts = s.split(",");
    // Одна запятая и не больше двух цифр после неё — дробь, иначе разряды.
    s = parts.length === 2 && parts[1].length <= 2 ? parts.join(".") : parts.join("");
  } else if ((s.match(/\./g)?.length ?? 0) > 1) {
    s = s.replace(/\./g, "");
  }
  return Number(s);
}

export function parseOfferAmount(raw: unknown): { amount: number } | { error: string } {
  const parsed = typeof raw === "string" ? parseRubAmount(raw) : NaN;
  // Как в БД: numeric(12,2) округляет до копеек; 0,004 станет 0 и не пройдёт `offer_amount > 0`.
  // toPrecision: 100.005 × 100 в двоичной арифметике — 10000.4999…, а БД округлит до 100.01.
  const amount = Math.round(Number((parsed * 100).toPrecision(15))) / 100;
  if (!Number.isFinite(amount) || amount < 0.01) return { error: "Укажите сумму предложения" };
  if (amount > OFFER_MAX) return { error: "Сумма: не больше 9 999 999 999" };
  return { amount };
}

/** Почта подписки. */
export const newsletterEmail = z.preprocess(
  formText,
  z
    .string()
    .trim()
    .max(LEAD_LIMITS.email, tooLong("Email", LEAD_LIMITS.email))
    .refine((v) => z.email().safeParse(v).success, "Введите корректный email"),
);

/** Источники подписки, которые шлёт сайт (`<Newsletter source>`), — иначе значение по умолчанию (D-08). */
export const NEWSLETTER_SOURCES = ["footer", "home"] as const;
export const NEWSLETTER_DEFAULT_SOURCE = "site";

export function newsletterSource(raw: FormDataEntryValue | null): string {
  return typeof raw === "string" && (NEWSLETTER_SOURCES as readonly string[]).includes(raw)
    ? raw
    : NEWSLETTER_DEFAULT_SOURCE;
}
