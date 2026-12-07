import "server-only";
import { logError } from "@/lib/logger";

/**
 * POST to Telegram with a timeout and one retry. Never throws. Неудача на последней попытке —
 * одна запись в журнал: только код ответа (или null при сбое сети), без текста заявки, адреса
 * запроса (в нём токен бота) и текста ошибки fetch.
 */
async function sendTelegram(token: string, chatId: string, text: string) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const body = JSON.stringify({ chat_id: chatId, text });
  let failedStatus: number | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) return;
      failedStatus = res.status;
      // 4xx won't get better on retry — stop.
      if (res.status >= 400 && res.status < 500) break;
    } catch {
      clearTimeout(timer);
      failedStatus = null;
    }
  }
  logError("Telegram не принял уведомление", { scope: "notify", code: failedStatus });
}

/**
 * Lead notification to the owner. Telegram Bot API if configured; otherwise a
 * server log без текста заявки (имя и контакты в журнал не пишем). Failures never block the inquiry from being saved.
 */
export async function notifyNewInquiry(lead: {
  name: string;
  contact: string;
  item?: string;
  source?: string | null;
}): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const text =
    `🟢 Новая заявка\n` +
    `Имя: ${lead.name}\n` +
    `Контакт: ${lead.contact}\n` +
    (lead.item ? `Предмет: ${lead.item}` : "Общий запрос") +
    (lead.source ? `\nИсточник: ${lead.source}` : "");

  if (!token || !chatId) {
    console.info("[inquiry] новая заявка получена, Telegram не настроен");
    return;
  }
  await sendTelegram(token, chatId, text);
}

/** Notify the owner of a new newsletter subscriber. Never throws. */
export async function notifyNewSubscriber(email: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const text = `✉️ Новая подписка на рассылку\nEmail: ${email}`;
  if (!token || !chatId) {
    console.info("[subscriber] новая подписка получена, Telegram не настроен");
    return;
  }
  await sendTelegram(token, chatId, text);
}
