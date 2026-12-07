/**
 * Общее состояние публичных форм заявок и подписки (CLAUDE.md §9). Без zod: модуль тянут клиентские
 * формы, а схемы проверки — на сервере (`lib/validation/lead.ts`).
 */

/** Поля формы, к которым привязывается ошибка (`aria-invalid` + `aria-describedby`). */
export type LeadField =
  | "customer_name"
  | "phone"
  | "email"
  | "telegram"
  | "message_ru"
  | "offer_amount"
  | "consent";

export type LeadTextField = Exclude<LeadField, "consent">;

const TEXT_FIELDS: readonly LeadTextField[] = [
  "customer_name",
  "phone",
  "email",
  "telegram",
  "message_ru",
  "offer_amount",
];

/** Лимиты полей с ПДн: одни и те же у схемы на сервере и у `maxLength` полей формы. */
export const LEAD_LIMITS = {
  customer_name: 120,
  phone: 40,
  telegram: 80,
  email: 254,
  message_ru: 3000,
} as const;

/** Что посетитель ввёл — форма показывает это снова после ошибки (и без JS, при новом рендере). */
export type LeadValues = Partial<Record<LeadTextField, string>> & { consent?: boolean };

export interface LeadState {
  ok?: boolean;
  /** Текст ошибки по-русски (role="alert"). */
  error?: string;
  /** Поле, к которому относится ошибка; нет — ошибка формы целиком (сбой сервера, лимит). */
  field?: LeadField;
  /** Введённое — только при ошибке. */
  values?: LeadValues;
}

/** Длиннее лимитов схемы ответ не бывает: огромное поле обратно целиком не отправляем. */
const ECHO_MAX = 5000;

const LEAD_FIELDS: ReadonlySet<string> = new Set<LeadField>([...TEXT_FIELDS, "consent"]);

export function isLeadField(v: unknown): v is LeadField {
  return typeof v === "string" && LEAD_FIELDS.has(v);
}

/** Согласие на обработку ПДн (152-ФЗ): флажок формы шлёт `consent=1`. */
export function hasConsent(formData: FormData): boolean {
  const v = formData.get("consent");
  return v === "1" || v === "on" || v === "true";
}

/** Введённое в форму — только известные поля, строки не длиннее `ECHO_MAX`. Ловушка для ботов не возвращается. */
export function submittedValues(formData: FormData): LeadValues {
  const values: LeadValues = { consent: hasConsent(formData) };
  for (const name of TEXT_FIELDS) {
    const v = formData.get(name);
    if (typeof v === "string") values[name] = v.slice(0, ECHO_MAX);
  }
  return values;
}

/** Ответ действия с ошибкой: текст, поле и введённое — форма не теряет ввод (B-01). */
export function leadFailure(formData: FormData, error: string, field?: LeadField): LeadState {
  return { error, ...(field ? { field } : {}), values: submittedValues(formData) };
}
