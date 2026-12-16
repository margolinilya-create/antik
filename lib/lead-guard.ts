import "server-only";
import { isSupabaseConfigured } from "@/lib/env";
import { isHoneypotFilled } from "@/lib/honeypot";
import { hasConsent, leadFailure } from "@/lib/lead-form";
import { logError } from "@/lib/logger";
import { leadRateLimited } from "@/lib/ratelimit";
import { createClient } from "@/lib/supabase/server";

/**
 * Первая проверка каждого действия заявок. Заполненная ловушка — бот: действие отвечает
 * обычным успехом, ничего не пишет, не уведомляет и не трогает лимитер. Одна строка в журнале
 * (без содержимого формы) нужна, чтобы ложное срабатывание было видно.
 */
export function honeypotTripped(formData: FormData): boolean {
  if (!isHoneypotFilled(formData)) return false;
  logError("Сработала ловушка для ботов: заявка отброшена", { scope: "honeypot", code: null });
  return true;
}

/** Сбой БД при поиске предмета: ни ложной причины («недоступен»), ни потерянной заявки без следа. */
export const LEAD_RETRY_ERROR = "Не удалось отправить заявку. Попробуйте ещё раз чуть позже.";

const LOCAL_KEY = "1".repeat(64);

/** После проверки полей, до любого обращения к БД. Одинаково для всех семи форм. */
export async function prepareLead(formData: FormData) {
  if (!hasConsent(formData)) {
    return { failure: leadFailure(formData, "Подтвердите согласие на обработку персональных данных", "consent") } as const;
  }
  if (await leadRateLimited()) {
    return { failure: leadFailure(formData, "Слишком много обращений. Попробуйте позже.") } as const;
  }

  const production = process.env.RELIQUA_ENV === "production";
  const intakeKey = process.env.RELIQUA_INTAKE_KEY ?? (production ? "" : LOCAL_KEY);
  if (!isSupabaseConfigured || !/^[0-9a-f]{64}$/.test(intakeKey) || (production && intakeKey === LOCAL_KEY)) {
    logError("Приём заявок не настроен", { scope: "prepareLead", code: null });
    return { failure: leadFailure(formData, LEAD_RETRY_ERROR) } as const;
  }
  return { supabase: await createClient({ intakeKey }) } as const;
}
