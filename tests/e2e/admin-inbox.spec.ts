import { expect, test, type Page } from "@playwright/test";
import { OWNER, anonClient, loginAsOwner } from "./helpers";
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
  const db = anonClient();
  const { error } = await db.from("inquiries").insert([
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
    const inserted = await anonClient().from("inquiries").insert({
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
  const inserted = await anonClient().from("inquiries").insert({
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
