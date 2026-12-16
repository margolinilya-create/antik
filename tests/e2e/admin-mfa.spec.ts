import { createHmac, randomUUID } from "node:crypto";
import { expect, test, type Locator } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

// Только одноразовый пользователь локального стека. В отчёте не должно быть QR или кодов.
test.use({ trace: "off", screenshot: "off", video: "off" });

function currentCode(secret: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bytes = [];
  let accumulator = 0;
  let bits = 0;
  for (const c of secret.toUpperCase().replace(/=+$/, "")) {
    const digit = alphabet.indexOf(c);
    if (digit < 0) throw new Error("Не удалось прочитать тестовый ключ TOTP");
    accumulator = (accumulator << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((accumulator >>> bits) & 255);
    }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

// Не передавать временный пароль и код в сообщения об ошибках команды fill().
async function enterPrivate(field: Locator, value: string) {
  await field.evaluate((input, text) => { (input as HTMLInputElement).value = text; }, value);
}

test("TOTP для временного менеджера — подключение, вход, повторный запрос и выход", async ({ page, baseURL }) => {
  test.setTimeout(95_000);
  const key = process.env.RELIQUA_E2E_MFA_ADMIN_KEY;
  test.skip(!key, "Нужен отдельный служебный ключ тестового Supabase для одноразового аккаунта.");
  const url = resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL");
  if (!key || !url || !isLocalSupabaseUrl(url) || !baseURL || !isLocalSupabaseUrl(baseURL)) {
    throw new Error("Проверку TOTP можно запускать только на локальном стенде.");
  }
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, redirect: "error" }) },
  });
  const email = `mfa-${randomUUID()}@reliqua.test`;
  const password = randomUUID() + "Aa4!";
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error("Не удалось создать временного пользователя MFA.");
  const id = data.user.id;

  async function login() {
    await page.locator('input[name="email"]').fill(email);
    await enterPrivate(page.locator('input[name="password"]'), password);
    await page.getByRole("button", { name: "Войти", exact: true }).click();
  }

  try {
    const profile = await db.from("profiles").upsert({ id, role: "manager" });
    if (profile.error) throw new Error("Не удалось создать профиль менеджера.");
    await page.goto("/login?next=/admin");
    await login();
    await page.getByRole("link", { name: /Безопасность/ }).click();
    await expect(page.getByText("Проверка по коду выключена")).toBeVisible();
    const enrollment = page.waitForResponse((response) =>
      response.request().method() === "POST" && new URL(response.url()).pathname === "/auth/v1/factors");
    await page.getByRole("button", { name: "Подключить приложение" }).click();
    const response = await enrollment;
    if (!response.ok()) throw new Error("Проверьте, что TOTP включён в тестовом Auth.");
    const secret = (await response.json()).totp?.secret;
    if (typeof secret !== "string" || !secret) throw new Error("Нет тестового ключа TOTP.");
    const qr = page.getByRole("img", { name: /QR-код/ });
    await expect.poll(() => qr.evaluate((image) => (image as HTMLImageElement).naturalWidth > 0)).toBe(true);
    const code = page.getByLabel("Код из приложения");
    await enterPrivate(code, currentCode(secret));
    await page.getByRole("button", { name: "Подтвердить подключение" }).click();
    await expect(page.getByText("Проверка по коду включена")).toBeVisible();
    await page.getByRole("button", { name: "Выйти" }).click();
    await page.waitForURL((u) => u.pathname === "/login");
    await login();
    await page.waitForURL((u) => u.pathname === "/login/verify");
    await expect(code).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Разделы админки" })).toHaveCount(0);

    // При прямом переходе с установленной cookie уровня aal1 код требуется повторно.
    const target = "/admin/inquiries?type=question";
    await page.goto(target);
    await page.waitForURL((u) => u.pathname === "/login/verify" && u.searchParams.get("next") === target);
    await page.getByRole("button", { name: "Выйти" }).click();
    await page.waitForURL((u) => u.pathname === "/login" && u.searchParams.get("next") === target);
    await login();
    await expect(code).toBeVisible();
    // Для повторного входа нужен свежий код, использованный при подключении мог ещё не смениться.
    await new Promise((resolve) => setTimeout(resolve, 31_000 - (Date.now() % 30_000)));
    await enterPrivate(code, currentCode(secret));
    await page.getByRole("button", { name: "Подтвердить вход" }).click();
    await page.waitForURL((u) => u.pathname + u.search === target);
    await expect(page.getByRole("navigation", { name: "Разделы админки" })).toBeVisible();
    // В открытой карточке заявки нижняя навигация скрыта. Проверяем меню на обзоре.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin");
    await page.getByRole("navigation", { name: "Основное меню" }).getByRole("button", { name: "Ещё", exact: true }).click();
    await page.getByRole("dialog").getByRole("link", { name: /Безопасность/ }).click();
    await expect(page.getByText("Проверка по коду включена")).toBeVisible();
  } finally {
    const removed = await db.auth.admin.deleteUser(id);
    if (removed.error) throw new Error("Не удалось удалить временного пользователя MFA.");
  }
});
