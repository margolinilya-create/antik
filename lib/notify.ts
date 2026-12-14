import "server-only";
import { logError } from "@/lib/logger";

/**
 * POST to Telegram with a timeout and one retry. Never throws. Неудача на последней попытке —
 * одна запись в журнал: только код ответа (или null при сбое сети), без текста заявки, адреса
 * запроса (в нём токен бота) и текста ошибки fetch.
 */
async function sendTelegram(token: string, chatId: string, text: string) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const body = JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } });
  let failedStatus: number | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body,
        signal: controller.signal,
      });
      if (res.ok) return;
      failedStatus = res.status;
      // 4xx won't get better on retry — stop.
      if (res.status >= 400 && res.status < 500) break;
    } catch {
      failedStatus = null;
    } finally {
      clearTimeout(timer);
    }
  }
  logError("Telegram не принял уведомление", { scope: "notify", code: failedStatus });
}

// Только значения, определённые сервером. В Telegram не передаются поля формы,
// имена предметов, параметры перехода, контакты, идентификаторы и текст заявки.
const LABELS = {
  reserve: "Запрос из корзины",
  offer: "Предложение цены",
  sell: "Оценка предмета",
  sourcing: "Подбор предмета",
  question: "Запрос фото или видео",
  waitlist: "Лист ожидания",
} as const;

export async function notifyNewInquiry(kind: keyof typeof LABELS): Promise<void> {
  if (typeof kind !== "string" || !Object.hasOwn(LABELS, kind)) return;
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    console.info("[inquiry] новая заявка получена, Telegram не настроен");
    return;
  }
  const link = `https://reliqua.ru/admin/inquiries?type=${kind}`;
  await sendTelegram(token, chatId, `RELIQUA · Новая заявка\n${LABELS[kind]}\n${link}`);
}
