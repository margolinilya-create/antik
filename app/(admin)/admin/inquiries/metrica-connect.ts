"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ensureOwner } from "@/lib/supabase/auth";
import { canStoreMetricaToken, storeMetricaToken } from "@/lib/admin/metrica-store";
import { createMetricaAuthorization, exchangeMetricaCode } from "@/lib/admin/metrica-pkce";
import { probeMetricaHistory } from "@/lib/admin/metrica-upload";

const cookie = "__Host-reliqua-metrica";
const ttl = 600;
const denied = { error: "Подключить Метрику может только владелец." };
const restart = { error: "Начните подключение заново и введите новый код Яндекса." };
// На VPS один процесс Next. При перезапуске или смене версии начинаем заново.
const pending = new Map<string, { clientId: string; verifier: string; browser: string; until: number }>();

export async function beginMetricaConnection(clientId: string): Promise<{ url?: string; error?: string }> {
  const owner = await ensureOwner().catch(() => null);
  if (!owner) return denied;
  if (typeof clientId !== "string" || !/^[a-f0-9]{32}$/i.test(clientId)) return { error: "Проверьте ClientID." };
  try {
    if (!(await canStoreMetricaToken())) return { error: "Серверу недоступно защищённое хранилище для токена. Авторизация не начата." };
    const { verifier, url } = createMetricaAuthorization(clientId);
    const browser = randomBytes(32).toString("hex");
    (await cookies()).set(cookie, browser, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: ttl });
    pending.set(owner.id, { clientId, verifier, browser, until: Date.now() + ttl * 1000 });
    return { url };
  } catch { return restart; }
}

export async function finishMetricaConnection(code: string): Promise<{ ok?: boolean; error?: string }> {
  const owner = await ensureOwner().catch(() => null);
  if (!owner) return denied;
  const jar = await cookies();
  const entry = pending.get(owner.id);
  if (!entry || entry.browser !== jar.get(cookie)?.value) return restart;
  pending.delete(owner.id);
  jar.delete(cookie);
  if (entry.until <= Date.now() || typeof code !== "string" || !/^[a-zA-Z0-9_-]{6,128}$/.test(code)) return restart;
  try {
    const value = await exchangeMetricaCode(entry.clientId, entry.verifier, code);
    if (!value) return { error: "Яндекс не подтвердил обмен кода. Проверьте приложение и начните заново." };
    const access = await probeMetricaHistory(value.token);
    if (!access.ok) return { error: access.message + " Новый токен не сохранён." };
    if (!(await storeMetricaToken(value))) return { error: "Не удалось сохранить и проверить подключение на сервере." };
    revalidatePath("/admin/inquiries");
    return { ok: true };
  } catch { return restart; }
}
