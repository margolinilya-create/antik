import { expect, test } from "@playwright/test";
import { anonClient, loginAsOwner } from "./helpers";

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

test("подписчики: поиск, выгрузка CSV и удаление по отзыву согласия", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const { error } = await anonClient().from("subscribers").insert({ email, source: "e2e" });
  expect(error).toBeNull();

  await loginAsOwner(page);
  await page.goto(`/admin/subscribers?q=${encodeURIComponent(email)}`);
  const row = page.locator("tr[data-subscriber]", { hasText: email });
  await expect(row).toBeVisible();

  const csv = await page.request.get("/admin/subscribers/export");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain(email);

  page.once("dialog", (d) => d.accept());
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0);
  expect(await (await page.request.get("/admin/subscribers/export")).text()).not.toContain(email);
});
