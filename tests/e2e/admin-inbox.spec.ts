import { expect, test, type Page } from "@playwright/test";
import { OWNER, anonClient, intakeFixtureClient, loginAsOwner } from "./helpers";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

// Защищённую cookie поиска отправляет браузер в контексте самой страницы.
async function exportCsv(page: Page) {
  return page.getByRole("link", { name: "Скачать CSV" }).evaluate(async (link: HTMLAnchorElement) => {
    const response = await fetch(link.href);
    return { status: response.status, text: await response.text() };
  });
}

test.beforeEach(() => {
  if (!isLocalSupabaseUrl(resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL") ?? "")) throw new Error("Нужен локальный Supabase");
});

test("телефон — закрытый поиск, период, CSV и возврат из карточки без потери фильтров", async ({ page }) => {
  const id = crypto.randomUUID();
  const email = `inbox-${id}@example.com`;
  const { error } = await intakeFixtureClient().from("inquiries").insert([
    { id, customer_name: "Тест входящих", email, type: "question", message_ru: "Я".repeat(2500) },
    { customer_name: "Другая запись", id: crypto.randomUUID(), email: "other-" + id + "@example.com", type: "question" },
  ]);
  expect(error).toBeNull();

  await page.setViewportSize({ width: 320, height: 720 });
  await loginAsOwner(page);
  await page.goto("/admin/inquiries?type=question");
  const input = page.getByRole("searchbox", { name: "Найти заявку" });
  await input.fill(email);
  await input.press("Enter");
  await expect(page).toHaveURL(/search=[0-9a-f-]{36}/);
  const search = new URL(page.url()).searchParams.get("search");
  expect(decodeURIComponent(page.url())).not.toContain(email);
  const row = page.locator(`[data-row="${id}"]`);
  await expect(row).toBeVisible();
  await expect(page.locator("[data-row]")).toHaveCount(1);

  await page.getByRole("button", { name: "Фильтры заявок" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Дата с").fill("2020-01-01");
  await dialog.getByLabel("Дата по").fill("2020-01-02");
  await dialog.getByRole("button", { name: "Применить" }).click();
  await expect(page.getByText("Нет заявок с такими фильтрами.")).toBeVisible();
  const emptyCsv = await exportCsv(page);
  expect(emptyCsv.status).toBe(200);
  expect(emptyCsv.text).not.toContain(email);
  await page.getByRole("link", { name: "Сбросить фильтры" }).click();
  await expect(row).toBeVisible();
  const listUrl = page.url();
  const csv = await exportCsv(page);
  expect(csv.status).toBe(200);
  const contents = csv.text;
  expect(contents).toContain(email);
  expect(contents).not.toContain("other-" + id);

  await row.click();
  await expect(page).toHaveURL((url) => url.searchParams.get("id") === id && url.searchParams.get("search") === search);
  await expect(page.getByRole("link", { name: "Почта" })).toHaveAttribute("href", "mailto:" + email);
  await expect(page.getByRole("link", { name: "Позвонить" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Назад к заявкам" }).click();
  await expect(page).toHaveURL(listUrl);
  await expect(input).toHaveValue(email);
  await expect(row).toBeInViewport();
});

test("корзина из двух предметов — редактор, резерв, продажа, отмена только с подтверждением", async ({ page }) => {
  test.setTimeout(60_000);
  const id = crypto.randomUUID();
  const db = anonClient();
  expect((await db.auth.signInWithPassword(OWNER)).error).toBeNull();
  const { data: items, error } = await db.from("items").insert([1, 2].map((n) => ({
    slug: "e2e-inbox-" + id + "-" + n, title_ru: "Тестовая чашка " + n, status: "in_stock", price_on_request: true,
  }))).select("id,slug,title_ru");
  if (error || items?.length !== 2) throw new Error("Не удалось создать предметы");
  const ids = items.map((i) => i.id);
  try {
    const inserted = await intakeFixtureClient().from("inquiries").insert({
      id, type: "reserve", customer_name: "Корзина E2E", phone: "+70000000000", source: "cart",
      items_snapshot: items.map((i, index) => ({
        ...(index ? { item_id: i.id } : {}), slug: i.slug, title: i.title_ru, price: null,
      })),
    });
    expect(inserted.error).toBeNull();
    await loginAsOwner(page);
    await page.goto("/admin/inquiries?item=" + ids[0]);
    await page.locator(`[data-row="${id}"]`).click();
    await expect(page).toHaveURL((url) => url.searchParams.get("id") === id);
    const card = page.locator(`[data-inquiry="${id}"]`);
    const url = page.url();
    await card.getByRole("link", { name: items[0].title_ru, exact: true }).click();
    await expect(page).toHaveURL((u) => u.pathname === `/admin/items/${ids[0]}/edit` && u.searchParams.get("from") === new URL(url).pathname + new URL(url).search);
    await page.getByRole("link", { name: "Назад", exact: true }).click();
    await expect(page).toHaveURL(url);
    await card.getByRole("button", { name: "Зарезервировать 2 предмета" }).click();
    await expect(card.getByText(/резерв этой заявки/)).toHaveCount(2);
    page.once("dialog", (d) => d.accept());
    await card.getByRole("button", { name: "Продано" }).click();
    await expect(card.getByRole("combobox")).toHaveValue("won");
    const undo = card.getByRole("button", { name: "Вернуть в продажу" });
    page.once("dialog", (d) => d.dismiss());
    await undo.click();
    await expect(card.getByRole("combobox")).toHaveValue("won");
    expect((await db.from("items").select("id").in("id", ids).eq("status", "sold")).data).toHaveLength(2);
    page.once("dialog", (d) => d.accept());
    await undo.click();
    await expect(card.getByRole("combobox")).toHaveValue("in_progress");
    await expect(card.getByRole("button", { name: "Зарезервировать 2 предмета" })).toBeVisible();
    expect((await db.from("items").select("id").in("id", ids).eq("status", "in_stock")).data).toHaveLength(2);
  } finally {
    const current = (await db.from("inquiries").select("status,updated_at").eq("id", id).maybeSingle()).data;
    if (current?.status === "won") {
      await db.rpc("cancel_inquiry_sale", { p_inquiry_id: id, p_expected_updated_at: current.updated_at, p_expected_item_ids: ids });
    } else if (current?.status === "in_progress") {
      const active = await db.from("item_reservations").select("id").eq("inquiry_id", id).is("closed_at", null);
      if (active.data?.length) await db.rpc("change_inquiry_reservation", {
        p_inquiry_id: id, p_action: "released", p_expected_updated_at: current.updated_at, p_expected_item_ids: ids,
      });
    }
    const remaining = await db.from("items").select("id,updated_at").in("id", ids);
    for (const item of remaining.data ?? []) {
      const archived = await db.rpc("set_item_status", { p_id: item.id, p_status: "archived", p_expected_updated_at: item.updated_at });
      expect(archived.error).toBeNull();
    }
  }
});

test("менеджер ведёт каталог и заявки, обе выгрузки закрыты и при прямом запросе", async ({ page }) => {
  await page.goto("/login?next=/admin");
  await page.locator('input[name="email"]').fill("manager@reliqua.test");
  await page.locator('input[name="password"]').fill(OWNER.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByRole("heading", { name: "Обзор" })).toBeVisible();
  await page.goto("/admin/items/new");
  await expect(page.getByRole("button", { name: "Создать черновик" })).toBeEnabled();
  for (const section of ["inquiries", "subscribers"]) {
    await page.goto("/admin/" + section);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator('a[href*="/export"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Удалить/ })).toHaveCount(0);
    expect((await page.request.get("/admin/" + section + "/export")).status()).toBe(403);
  }
});

test("выбранная заявка остаётся открытой после выхода из фильтра, текст заметки не теряется", async ({ page }) => {
  const id = crypto.randomUUID();
  const inserted = await intakeFixtureClient().from("inquiries").insert({
    id, type: "question", customer_name: "Тест открытой заявки", phone: "+70000000000",
  });
  expect(inserted.error).toBeNull();
  await loginAsOwner(page);
  await page.goto("/admin/inquiries?status=new");
  await expect(page).toHaveURL((url) => url.searchParams.get("id") === id);
  await expect(page.locator('head meta[name="robots"]')).toHaveCount(1);
  await expect(page.locator('head title')).toHaveCount(1);
  const card = page.locator(`[data-inquiry="${id}"]`);
  const note = card.getByRole("textbox");
  await note.fill("Перезвонить");
  await card.getByRole("combobox").selectOption("in_progress");
  await expect(card.getByRole("combobox")).toHaveValue("in_progress");
  await expect(note).toHaveValue("Перезвонить");
  await expect(page.locator(`[data-row="${id}"]`)).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Предметы", exact: true }).click();
  await expect(note).toHaveValue("Перезвонить");
});

test("CRM: из подбора в интересанты, напоминание, поиск, защита от дубля и закрытие", async ({ page }) => {
  test.setTimeout(90_000);
  const name = "CRM " + Date.now();
  const email = "test-" + Date.now() + "@reliqua.test";
  const id = crypto.randomUUID();
  const { error } = await intakeFixtureClient().from("inquiries").insert({
    id, type: "sourcing", customer_name: name, email, message_ru: "Ищу чашку",
  });
  expect(error).toBeNull();
  await loginAsOwner(page);
  const overview = page.locator("a.admin-recent", { hasText: name });
  await expect(overview).toBeVisible();
  await expect(overview.getByLabel("Без фото")).toHaveCount(0);
  await expect(overview.locator(".inquiry-symbol")).toBeVisible();
  const number = await overview.locator(".inquiry-number").innerText();
  expect(number).toMatch(/^№ \d+$/);
  await overview.click();
  const inquiry = page.locator('[data-inquiry="' + id + '"]');
  await expect(inquiry).toContainText("Заявка " + number);
  const search = page.getByRole("searchbox", { name: "Найти заявку" });
  await search.fill(number);
  await search.press("Enter");
  await expect(page).toHaveURL(/search=/);
  await expect(page.locator("[data-row]")).toHaveCount(1);
  await expect(inquiry).toBeVisible();
  expect((await exportCsv(page)).text).toContain(email);
  await inquiry.getByRole("link", { name: "Добавить в интересанты" }).click();
  const dialog = page.getByRole("dialog", { name: "Добавить интересанта" });
  await expect(dialog.getByLabel("Имя клиента")).toHaveValue(name);
  await expect(dialog.getByLabel("Телефон, email или Telegram")).toHaveValue(email);
  await dialog.locator(".crm-options button").first().click();
  await dialog.getByLabel("Связаться").fill("2025-01-02");
  await dialog.getByLabel("Заметка").fill("Уточнить размер");
  await dialog.getByRole("button", { name: "Добавить", exact: true }).click();
  const row = page.locator("[data-interest]", { hasText: name });
  await expect(row).toContainText("Уточнить размер", { timeout: 12_000 });
  await page.getByRole("button", { name: "Связаться", exact: true }).click();
  await expect(row).toContainText("Просрочено");
  const find = page.getByRole("searchbox", { name: "Найти интересанта" });
  await find.fill(email);
  await find.press("Enter");
  await expect(page.locator("[data-interest]")).toHaveCount(1);
  expect(decodeURIComponent(page.url())).not.toContain(email);
  await row.getByRole("button", { name: "Ещё предмет" }).click();
  await dialog.locator(".crm-options button").first().click();
  await dialog.getByRole("button", { name: "Добавить", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("уже есть");
  page.once("dialog", (d) => d.accept());
  await dialog.getByRole("button", { name: "Отмена" }).click();
  await page.setViewportSize({ width: 320, height: 760 });
  await row.getByRole("button", { name: "Изменить" }).click();
  const editor = page.getByRole("dialog", { name: "Карточка интереса" });
  await expect(editor).toBeVisible();
  expect(await editor.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await editor.getByLabel("Статус").selectOption("closed");
  await editor.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByRole("button", { name: "Закрытые", exact: true })).toHaveAttribute("aria-pressed", "true", { timeout: 12_000 });
  await expect(row).toContainText("Закрыт");
  await expect(row).not.toContainText("Просрочено");
  await row.getByRole("button", { name: "Изменить" }).click();
  page.once("dialog", (d) => d.accept());
  await editor.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0, { timeout: 12_000 });
});

test("CRM: добавление из редактора с телефона сразу выбирает предмет", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsOwner(page);
  await page.goto("/admin/items");
  await page.locator('main a[href*="/edit?"]:visible').first().click();
  await page.waitForURL(/\/admin\/items\/[^/]+\/edit/);
  const title = await page.locator("main h1").innerText();
  await page.getByRole("link", { name: "Интересанты по предмету" }).click();
  await expect(page.locator(".crm-subject")).toContainText(title);
  await page.getByRole("button", { name: "Добавить интересанта" }).click();
  const dialog = page.getByRole("dialog", { name: "Добавить интересанта" });
  await expect(dialog.locator(".crm-choice")).toContainText(title);
  const client = "Анна " + Date.now();
  await dialog.getByLabel("Имя клиента").fill(client);
  await dialog.getByLabel("Телефон, email или Telegram").fill("+7 900 000 00 19");
  await dialog.getByRole("button", { name: "Добавить", exact: true }).click();
  const row = page.locator("[data-interest]", { hasText: client });
  await expect(row).toContainText(title, { timeout: 12_000 });
  await page.reload();
  await expect(row).toBeVisible();
  const firstUrl = page.url();
  const current = await page.locator(".crm-subject small").innerText();
  await row.getByRole("button", { name: "Ещё предмет" }).click();
  await expect(dialog.getByLabel("Имя клиента")).toHaveValue(client);
  await expect(dialog.getByLabel("Телефон, email или Telegram")).toHaveValue("+7 900 000 00 19");
  await dialog.locator(".crm-options button").filter({ hasNotText: current }).first().click();
  await dialog.getByRole("button", { name: "Добавить", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/admin/interests" && url.href !== firstUrl);
  await expect(row).toBeVisible();
  await expect(page.locator(".crm-subject small")).not.toHaveText(current);
  await row.getByRole("button", { name: "Изменить" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("dialog").getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0, { timeout: 12_000 });
  await page.goto(firstUrl);
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Изменить" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("dialog").getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0, { timeout: 12_000 });
});
