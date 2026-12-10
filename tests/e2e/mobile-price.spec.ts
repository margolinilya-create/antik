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
