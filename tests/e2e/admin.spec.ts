import { expect, test } from "@playwright/test";
import { loginAsOwner } from "./helpers";

// Тесты меняют данные локальной БД и возвращают их обратно — строго по очереди.
test.describe.configure({ mode: "serial" });

test("владелец входит: дашборд и меню админки", async ({ page }) => {
  await loginAsOwner(page);
  await expect(page.getByRole("heading", { name: "Дашборд" })).toBeVisible();
  for (const name of ["Предметы", "Заявки", "Справочники"]) {
    await expect(page.getByRole("link", { name }).first()).toBeVisible();
  }
});

test("заявки: фильтры в адресе и выгрузка CSV владельцу", async ({ page, playwright }) => {
  await loginAsOwner(page);
  await page.goto("/admin/inquiries");
  await page.locator("[data-inquiry-filters]").getByRole("link", { name: "Новая" }).click();
  await expect(page).toHaveURL(/status=new/);
  await page.locator("[data-inquiry-filters]").getByRole("link", { name: "Вопрос" }).click();
  await expect(page).toHaveURL(/status=new&type=question|type=question&status=new/);

  const csv = await page.request.get("/admin/inquiries/export?status=new");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toBe("text/csv; charset=utf-8");
  expect(csv.headers()["cache-control"]).toBe("no-store");
  const body = await csv.text();
  expect(body.charCodeAt(0)).toBe(0xfeff);
  expect(body).toContain("Дата;Тип;Статус;Имя");

  // Без сессии выгрузки нет: proxy уводит на вход.
  const anon = await playwright.request.newContext({ baseURL: "http://127.0.0.1:4187" });
  const denied = await anon.get("/admin/inquiries/export", { maxRedirects: 0 });
  expect([307, 308]).toContain(denied.status());
  expect(denied.headers()["location"]).toContain("/login");
  await anon.dispose();
});
