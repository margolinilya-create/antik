import "server-only";
import { HONEYPOT_FIELD } from "@/lib/honeypot";
import { logError } from "@/lib/logger";

/**
 * Первая проверка каждого действия заявок. Заполненная ловушка — бот: действие отвечает
 * обычным успехом, ничего не пишет, не уведомляет и не трогает лимитер. Одна строка в журнале
 * (без содержимого формы) нужна, чтобы ложное срабатывание было видно.
 */
export function honeypotTripped(formData: FormData): boolean {
  const value = formData.get(HONEYPOT_FIELD);
  if (value === null || value === "") return false;
  logError("Сработала ловушка для ботов: заявка отброшена", { scope: "honeypot", code: null });
  return true;
}

/** Сбой БД при поиске предмета: ни ложной причины («недоступен»), ни потерянной заявки без следа. */
export const LEAD_RETRY_ERROR = "Не удалось отправить заявку. Попробуйте ещё раз чуть позже.";
