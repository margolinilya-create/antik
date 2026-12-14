/**
 * Ловушка для ботов в публичных формах заявок: поле, которое человек не видит и не заполняет.
 * Имя поля общее для компонента (`components/marketing/Honeypot.tsx`) и серверной проверки
 * (`lib/lead-guard.ts`); модуль без зависимостей, чтобы его мог импортировать клиент.
 */
export const HONEYPOT_FIELD = "extra_info";

/** Одинаковое правило для записи заявки и подсчёта целей, включая пробелы. */
export function isHoneypotFilled(formData: FormData): boolean {
  const value = formData.get(HONEYPOT_FIELD);
  return value !== null && value !== "";
}
