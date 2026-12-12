import { test, expect } from "@playwright/test";
import { anonClient } from "./helpers";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("на телефоне запрос цены открывает форму с выбранным предметом", async ({ page }) => {
  const { data, error } = await anonClient().from("items").select("slug")
    .eq("status", "in_stock").eq("price_on_request", true).limit(1).single();
  if (error || !data) throw new Error("В тестовой базе нужен доступный предмет с ценой по запросу");
  const path = `/item/${data.slug}`;
  await page.goto(path);
  await page.locator("#item-cta").getByRole("button", { name: "Узнать цену" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.locator(`a[href="${path}"]`).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Отправить заявку" })).toBeVisible();
});

// Full purchase flow against the local fixture DB only (no real client leads).
test("мобильная заявка на цену: отправка и подтверждение", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  const { data, error } = await anonClient().from("items").select("slug")
    .eq("status", "in_stock").eq("price_on_request", true).limit(1).single();
  if (error || !data) throw new Error("В тестовой базе нужен доступный предмет с ценой по запросу");
  await page.goto(`/item/${data.slug}`);
  await page.locator("#item-cta").getByRole("button", { name: "Узнать цену" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.locator("#cart-name").fill("E2E Мобильная заявка");
  await page.locator("#cart-email").fill("e2e-mobile@example.com");
  await page.locator("#cart-consent").check();
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Заявка отправлена" })).toBeVisible();
});
