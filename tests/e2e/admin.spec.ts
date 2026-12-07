import { expect, test } from "@playwright/test";
import { anonClient, localStorageObjectUrl, loginAsOwner } from "./helpers";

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

test("мастер: девиз из справочника виден на странице мастера", async ({ page }) => {
  await page.goto("/brands");
  const href = await page.locator('a[href^="/maker/"]').first().getAttribute("href");
  const slug = href!.split("/").pop()!;
  await loginAsOwner(page);
  await page.goto("/admin/taxonomy");
  const row = page.locator(`[data-term="makers:${slug}"]`);
  const setTagline = async (value: string) => {
    await row.getByTitle("Подробнее").click();
    await row.getByLabel("Девиз").fill(value);
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(row.getByLabel("Девиз")).toBeHidden();
  };
  await row.getByTitle("Подробнее").click();
  const before = await row.getByLabel("Девиз").inputValue();
  await row.getByTitle("Подробнее").click();

  const mark = `e2e-девиз-${Date.now()}`;
  await setTagline(mark);
  await page.goto(`/maker/${slug}`);
  await expect(page.getByText(mark)).toBeVisible();

  await page.goto("/admin/taxonomy");
  await setTagline(before);
});

test("справочники: используемую запись удалить нельзя, новую — можно", async ({ page }) => {
  // Категория, у которой есть предметы, — прямо из витрины, без привязки к демо-слагам.
  const { data } = await anonClient().from("items").select("categories!inner(slug)").limit(1);
  const slug = (data as unknown as { categories: { slug: string } }[])[0].categories.slug;

  await loginAsOwner(page);
  page.on("dialog", (d) => d.accept());
  await page.goto("/admin/taxonomy");
  const used = page.locator(`[data-term="categories:${slug}"]`);
  await expect(used).toBeVisible();
  await used.getByTitle("Удалить").click();
  await expect(used.getByRole("alert")).toHaveText(
    /^Нельзя удалить: запись используется \(\d+ предмет[а-я]*\)\. Сначала выберите для этих предметов другое значение\.$/,
  );
  await page.reload();
  await expect(page.locator(`[data-term="categories:${slug}"]`)).toBeVisible();

  const name = `e2e term ${Date.now()}`;
  const techniques = page.locator("section", { has: page.getByRole("heading", { name: "Техники" }) });
  await techniques.getByPlaceholder("Новое значение").fill(name);
  await techniques.getByRole("button", { name: "+" }).click();
  const created = techniques.locator("[data-term]", { has: page.locator(`input[value="${name}"]`) });
  await expect(created).toBeVisible();
  await created.getByTitle("Удалить").click();
  await expect(created).toHaveCount(0);
  await page.reload();
  await expect(techniques.locator(`input[value="${name}"]`)).toHaveCount(0);
});

test("фото: PNG 3000×1000 уменьшается до 2560×853 и ложится в WebP; удалённое фото и черновик уходят из Storage", async ({ page }) => {
  await loginAsOwner(page);
  await page.goto("/admin/items/new");
  await page.locator('input[name="title_ru"]').fill(`e2e-фото-${Date.now()}`);
  await page.getByRole("button", { name: "Создать" }).click();
  await page.waitForURL(/\/admin\/items\/[0-9a-f-]+\/edit$/);

  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 3000;
    c.height = 1000;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#8a6d3b";
    ctx.fillRect(0, 0, 3000, 1000);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[type="file"]').setInputFiles({
    name: "big.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });

  const thumb = page.locator("[data-image-size]");
  await expect(thumb).toHaveAttribute("data-image-size", "2560×853");
  await expect(thumb.locator("img")).toHaveAttribute("src", /\.webp/);

  // Настоящее фото с домена сайта: превью раскодировано, адрес — /media, заголовки свои.
  const origin = new URL(page.url()).origin;
  const firstImg = thumb.first().locator("img");
  await expect.poll(() => firstImg.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  const current = await firstImg.evaluate((i: HTMLImageElement) => i.currentSrc);
  expect(current.startsWith(`${origin}/media/w`), current).toBe(true);
  const media = await page.request.get(current);
  expect(media.status()).toBe(200);
  const h = media.headers();
  expect(h["content-type"]).toMatch(/^image\//);
  expect(h["cache-control"]).toContain("immutable");
  expect(h["vary"]).toContain("Accept");
  expect(h["vercel-cdn-cache-control"]).toBeTruthy();
  expect(h["x-robots-tag"]).toBeUndefined();

  // Второе фото: одно удалим кнопкой «Удалить», второе уйдёт вместе с черновиком.
  await page.locator('input[type="file"]').setInputFiles({
    name: "second.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(thumb).toHaveCount(2);
  const files = await thumb.locator("img").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src") ?? ""));
  // Превью — /media/w…/<путь>; файл целиком отдаёт object endpoint локального Storage.
  const objectUrl = (src: string) => {
    const m = src.match(/^\/media\/w\d+\/(items\/[^?]+)$/);
    if (!m) throw new Error(`Не адрес /media: ${src}`);
    return localStorageObjectUrl(m[1]);
  };
  const [kept, removed] = files.map(objectUrl);
  for (const url of [kept, removed]) expect((await page.request.get(url)).status()).toBe(200);

  // ADM-3: стрелки порядка — поле касания не меньше 24×24 CSS px.
  for (const title of ["Левее", "Правее"]) {
    const box = await page.locator(`button[title="${title}"]`).first().boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(24);
    expect(box!.height).toBeGreaterThanOrEqual(24);
  }

  await page.getByRole("button", { name: "Удалить", exact: true }).nth(1).click();
  await expect(thumb).toHaveCount(1);
  await expect(page.locator('p[role="alert"]')).toHaveCount(0);
  expect((await page.request.get(removed)).status(), "удалённое фото не открывается по ссылке").not.toBe(200);
  expect((await page.request.get(kept)).status()).toBe(200);

  await page.getByRole("button", { name: "Удалить черновик" }).click();
  await page.getByRole("button", { name: "Да, удалить" }).click();
  await page.waitForURL(/\/admin\/items$/);
  expect((await page.request.get(kept)).status(), "файлы удалённого черновика не остаются в Storage").not.toBe(200);
});

test("журнал: черновик не виден, публикация, превью как на сайте, снятие с публикации", async ({ page }) => {
  const slug = `e2e-zhurnal-${Date.now()}`;
  await loginAsOwner(page);
  await page.goto("/admin/journal/new");
  // exact: подсказка под полем «Текст» содержит «## Заголовок» — без exact локатор найдёт два поля.
  await page.getByLabel("Заголовок", { exact: true }).fill("E2E статья журнала");
  await page.getByLabel("Адрес (slug)").fill(slug);
  await page.getByLabel("Текст").fill("Абзац с **жирным** словом.\n\n- пункт один\n- пункт два");
  await expect(page.locator("[data-journal-preview] strong")).toHaveText("жирным");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await page.waitForURL(/\/admin\/journal\/[0-9a-f-]+\/edit$/);

  expect((await page.request.get(`/journal/${slug}`)).status()).toBe(404);

  await page.getByLabel("Опубликовать на сайте").check();
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByRole("status")).toHaveText("Сохранено");
  const live = await page.request.get(`/journal/${slug}`);
  expect(live.status()).toBe(200);
  expect(await live.text()).toContain("<strong");

  await page.getByLabel("Опубликовать на сайте").uncheck();
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByRole("status")).toHaveText("Сохранено");
  expect((await page.request.get(`/journal/${slug}`)).status()).toBe(404);
});

test("заявка → резерв: на витрине «В резерве», снятие возвращает предмет", async ({ page }) => {
  const db = anonClient();
  // Самый старый предмет в наличии: спеки витрины берут первый (новый) предмет каталога.
  const { data: item } = await db
    .from("items")
    .select("id, slug, title_ru")
    .eq("status", "in_stock")
    .order("published_at", { ascending: true })
    .limit(1)
    .single();
  expect(item).not.toBeNull();
  const inquiryId = crypto.randomUUID();
  // Как посетитель с карточки предмета: вопрос о предмете, без returning (аноним заявки не читает).
  const { error } = await db.from("inquiries").insert({
    id: inquiryId, type: "question", customer_name: "E2E резерв", phone: "+70000000000",
    item_id: item!.id, source: "e2e",
  });
  expect(error).toBeNull();

  await loginAsOwner(page);
  await page.goto("/admin/inquiries?type=question");
  const card = page.locator(`[data-inquiry="${inquiryId}"]`);
  try {
    await card.getByRole("button", { name: "Зарезервировать" }).click();
    await expect(card.getByText("резерв этой заявки")).toBeVisible();
    await expect(card.getByRole("combobox")).toHaveValue("in_progress");

    const reserved = await page.request.get(`/item/${item!.slug}`);
    expect(await reserved.text()).toContain("В резерве");

    page.once("dialog", (d) => d.accept());
    await card.getByRole("button", { name: "Снять резерв" }).click();
    await expect(card.getByRole("button", { name: "Зарезервировать" })).toBeVisible();
    const back = await page.request.get(`/item/${item!.slug}`);
    const html = await back.text();
    expect(html).not.toContain("Сообщить, если освободится");
    expect(html).toContain("Приобрести");
  } finally {
    // Тест упал посередине — не оставляем предмет в резерве для остальных спеков.
    await page.goto("/admin/inquiries?type=question");
    const release = page.locator(`[data-inquiry="${inquiryId}"]`).getByRole("button", { name: "Снять резерв" });
    if (await release.isVisible()) {
      page.once("dialog", (d) => d.accept());
      await release.click();
      await expect(release).toBeHidden();
    }
  }
});
