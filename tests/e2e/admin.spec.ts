import { expect, test } from "@playwright/test";
import { OWNER, VIEWER, anonClient, intakeFixtureClient, localStorageObjectUrl, loginAsOwner } from "./helpers";

// Тесты меняют данные локальной БД и возвращают их обратно — строго по очереди.
test.describe.configure({ mode: "serial" });

test("вход с телефона возвращает к исходному фильтру заявок", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const target = "/admin/inquiries?status=new";
  await page.goto(target);
  await expect(page.getByRole("link", { name: "На сайт" })).toHaveAttribute("href", "/");
  const submit = page.getByRole("button", { name: "Войти", exact: true });
  await expect(submit).toBeInViewport({ ratio: 1 });
  await page.getByLabel("Электронная почта").fill(OWNER.email);
  const password = page.getByLabel("Пароль", { exact: true });
  await password.fill(OWNER.password);
  await page.getByRole("button", { name: "Показать пароль" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Скрыть пароль" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await submit.click();
  await expect(page).toHaveURL(target);
});

test("владелец входит: дашборд и меню админки", async ({ page }) => {
  await loginAsOwner(page);
  await expect(page.getByRole("heading", { name: "Обзор" })).toBeVisible();
  for (const name of ["Предметы", "Заявки", "Интересанты", "Справочники"]) {
    await expect(page.getByRole("link", { name }).first()).toBeVisible();
  }
});

test("на телефоне видны все колонки справочников и полное поле имени мастера", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await loginAsOwner(page);
  for (const section of ["factories", "marks", "clues", "glossary", "journal", "subscribers"]) {
    await page.goto(`/admin/${section}`);
    const table = page.getByRole("main").getByRole("table");
    await expect(table).toBeVisible();
    for (const size of [16, 20]) {
      await page.evaluate((px) => { document.documentElement.style.fontSize = px + "px"; }, size);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await table.evaluate((el) => {
        const container = el.parentElement!;
        const box = container.getBoundingClientRect();
        const columns = [...el.querySelectorAll("tbody td")];
        return Math.max(container.scrollWidth - container.clientWidth, ...columns.map((cell) => {
          const rect = cell.getBoundingClientRect();
          return Math.max(rect.right - box.right, box.left - rect.left, cell.scrollWidth - cell.clientWidth);
        }));
      });
      expect(overflow, `${section}, шрифт ${size}px`).toBeLessThanOrEqual(1);
    }
    const first = table.locator("tbody tr").first();
    if (await first.locator("td").count() > 1) {
      await expect(first.locator("td").nth(1).locator(".admin-cell-label")).toBeVisible();
    }
  }

  await page.goto("/admin/taxonomy");
  const maker = page.locator('[data-term^="makers:"]').first();
  const field = maker.getByRole("textbox", { name: /^Название/ });
  await expect(field).toBeVisible();
  expect(await field.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(200);
  const save = maker.getByRole("button", { name: "Сохранить" });
  await expect(save).toBeHidden();
  await field.fill("Мастерская на набережной");
  await expect(save).toBeVisible();
  await maker.getByTitle("Подробнее").click();
  await expect(field).toHaveValue("Мастерская на набережной");
  await expect(save).toBeVisible();
});

test("фильтр марок на телефоне сбрасывается, причины ограничения видны без наведения", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsOwner(page);
  await page.goto("/admin/marks");
  const filters = page.getByRole("search", { name: "Фильтр марок" });
  await filters.getByRole("textbox").fill("заведомо-несуществующее-клеймо");
  await filters.getByRole("button", { name: "Показать" }).click();
  await expect(page.getByText("Марок не найдено.")).toBeVisible();
  await filters.getByRole("link", { name: "Сбросить" }).click();
  await expect(page).toHaveURL(/\/admin\/marks$/);
  await expect(filters.getByRole("textbox")).toHaveValue("");
  const reasons = page.locator("tbody details").first();
  await reasons.locator("summary").click();
  await expect(reasons.getByRole("listitem").first()).toBeVisible();
});

test("телефон 390 px: страница не прокручивается вбок, дополнительные разделы доступны через «Ещё»", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsOwner(page);
  for (const path of ["/admin", "/admin/items", "/admin/inquiries", "/admin/showcase"]) {
    await page.goto(path);
    const nav = page.getByRole("navigation", { name: "Основное меню" });
    await expect(nav).toBeVisible();
    const widths = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      view: document.documentElement.clientWidth,
    }));
    expect(widths.page, `${path}: ширина документа`).toBe(widths.view);
    expect(await nav.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true);
    await expect(nav.getByRole("link", { name: "Добавить предмет" })).toBeInViewport();
  }
  const more = page.getByRole("navigation", { name: "Основное меню" }).getByRole("button", { name: "Ещё", exact: true });
  await more.click();
  const dialog = page.getByRole("dialog", { name: "Все разделы" });
  await expect(dialog.getByRole("link")).toHaveCount(12);
  await expect(dialog.getByRole("link", { name: /Безопасность/ })).toHaveAttribute("href", "/admin/security");
  await expect(dialog.getByRole("link", { name: "Витрина" })).toHaveAttribute("href", "/admin/showcase");
  await expect(dialog.getByRole("link", { name: "Интересанты" })).toHaveAttribute("href", "/admin/interests");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(more).toBeFocused();
  await more.click();
  const last = dialog.getByRole("link", { name: "Справочники" });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await last.click();
  await expect(page).toHaveURL(/\/admin\/taxonomy$/);
  await expect(page.getByRole("heading", { name: "Справочники" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true);
});

test("заявки: фильтры в адресе и выгрузка CSV владельцу", async ({ page, playwright }) => {
  await loginAsOwner(page);
  await page.goto("/admin/inquiries");
  await page.locator("[data-inquiry-filters]").getByRole("link", { name: "Новые" }).click();
  await expect(page).toHaveURL(/status=new/);
  await page.locator("[data-inquiry-filters]").getByRole("combobox", { name: "Тип заявки" }).selectOption("question");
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
  const { error } = await intakeFixtureClient().from("subscribers").insert({ email, source: "e2e" });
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
    await row.getByRole("button", { name: "Сохранить", exact: true }).click();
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
  await expect(used.getByRole("alert")).toContainText(
    /^Нельзя удалить: запись используется \(\d+ предмет[а-я]*\)\. Сначала выберите для этих предметов другое значение/,
  );
  // C-12: отказ называет предметы ссылками на их редактирование.
  const usedBy = used.getByRole("alert").locator('a[href^="/admin/items/"]');
  await expect(usedBy.first()).toBeVisible();
  expect(await usedBy.count()).toBeLessThanOrEqual(5);
  await usedBy.first().click();
  await page.waitForURL(/\/admin\/items\/[0-9a-f-]+\/edit$/);
  await page.goto("/admin/taxonomy");
  await page.reload();
  await expect(page.locator(`[data-term="categories:${slug}"]`)).toBeVisible();

  const name = `e2e term ${Date.now()}`;
  const techniques = page.locator("section", { has: page.getByRole("heading", { name: "Техники" }) });
  await techniques.getByLabel("Новое значение: Техники").fill(name);
  await techniques.getByRole("button", { name: "Добавить" }).click();
  const created = techniques.locator("[data-term]", { has: page.locator(`input[value="${name}"]`) });
  await expect(created).toBeVisible();
  await created.getByTitle("Удалить").click();
  await expect(created).toHaveCount(0);
  await page.reload();
  await expect(techniques.locator(`input[value="${name}"]`)).toHaveCount(0);
});

test("фото: PNG 3000×1000 уменьшается до 2560×853 и ложится в WebP; удалённое фото и черновик уходят из Storage", async ({ page }) => {
  await loginAsOwner(page);
  await createDraft(page, `e2e-фото-${Date.now()}`);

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

  await page.getByRole("button", { name: "Действия с фото" }).click();
  // ADM-3: стрелки порядка — поле касания не меньше 24×24 CSS px.
  for (const title of ["Левее", "Правее"]) {
    const box = await page.locator(`button[title="${title}"]`).first().boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(24);
    expect(box!.height).toBeGreaterThanOrEqual(24);
  }

  await page.getByRole("button", { name: "Показать фото 2" }).click();
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Удалить фото 2" }).click();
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
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.waitForURL(/\/admin\/journal\/[0-9a-f-]+\/edit$/);

  expect((await page.request.get(`/journal/${slug}`)).status()).toBe(404);

  await page.getByLabel("Опубликовать на сайте").check();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Сохранено");
  const live = await page.request.get(`/journal/${slug}`);
  expect(live.status()).toBe(200);
  expect(await live.text()).toContain("<strong");

  await page.getByLabel("Опубликовать на сайте").uncheck();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Сохранено");
  expect((await page.request.get(`/journal/${slug}`)).status()).toBe(404);
});

test("заявка → резерв: на витрине «В резерве», снятие возвращает предмет", async ({ page }) => {
  const db = anonClient();
  // Самый старый предмет в наличии: спеки витрины берут первый (новый) предмет каталога.
  const { data: item } = await db
    .from("items")
    .select("id, slug, title_ru, price, price_on_request")
    .eq("status", "in_stock")
    .order("published_at", { ascending: true })
    .limit(1)
    .single();
  expect(item).not.toBeNull();
  const inquiryId = crypto.randomUUID();
  // Как посетитель с карточки предмета: вопрос о предмете, без returning (аноним заявки не читает).
  const { error } = await intakeFixtureClient().from("inquiries").insert({
    id: inquiryId, type: "question", customer_name: "E2E резерв", phone: "+70000000000",
    item_id: item!.id, source: "e2e",
  });
  expect(error).toBeNull();

  await loginAsOwner(page);
  await page.goto(`/admin/inquiries?type=question&id=${inquiryId}`);
  const card = page.locator(`[data-inquiry="${inquiryId}"]`);
  try {
    await card.getByRole("button", { name: "Зарезервировать" }).click();
    await expect(card.getByText("резерв этой заявки")).toBeVisible();
    await expect(card.getByRole("combobox")).toHaveValue("in_progress");

    // Ревалидация по требованию — «при следующем визите»: регенерация, начатая до резерва, может один
    // раз отдать прежнюю страницу (так и в main до слияния, 2 из 8). Ждём свежую, как в admin-marks.
    await expect
      .poll(async () => (await page.request.get(`/item/${item!.slug}`)).text(), { timeout: 15_000 })
      .toContain("В резерве");

    page.once("dialog", (d) => d.accept());
    await card.getByRole("button", { name: "Снять резерв" }).click();
    await expect(card.getByRole("button", { name: "Зарезервировать" })).toBeVisible();
    const cta = item!.price_on_request || item!.price == null ? "Запросить стоимость" : "Приобрести";
    await expect
      .poll(async () => (await page.request.get(`/item/${item!.slug}`)).text(), { timeout: 15_000 })
      .toContain(cta);
    const html = await (await page.request.get(`/item/${item!.slug}`)).text();
    expect(html).not.toContain("Сообщить, если освободится");
  } finally {
    // Тест упал посередине — не оставляем предмет в резерве для остальных спеков.
    await page.goto(`/admin/inquiries?type=question&id=${inquiryId}`);
    const release = page.locator(`[data-inquiry="${inquiryId}"]`).getByRole("button", { name: "Снять резерв" });
    if (await release.isVisible()) {
      page.once("dialog", (d) => d.accept());
      await release.click();
      await expect(release).toBeHidden();
    }
  }
});

/** Ответ server action (POST на адрес страницы) — после него запись уже в БД. */
const actionDone = (page: import("@playwright/test").Page) =>
  page.waitForResponse((r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined);

test("предмет: alt-текст фото и быстрая смена статуса в списке сохраняются", async ({ page }) => {
  const title = `e2e-статус-${Date.now()}`;
  await loginAsOwner(page);
  const editUrl = await createDraft(page, title);

  try {
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 40;
      c.height = 30;
      c.getContext("2d")!.fillRect(0, 0, 40, 30);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator('input[type="file"]').setInputFiles({
      name: "alt.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
    const alt = page.getByPlaceholder("alt-текст");
    await expect(alt).toHaveCount(1);
    await page.getByRole("button", { name: "Действия с фото" }).click();

    // updateItemImageAlt: строка фото изменена — зелёная рамка, после перезагрузки текст на месте.
    const altText = "Ваза, вид спереди (e2e)";
    await alt.fill(altText);
    const altSaved = actionDone(page);
    await alt.blur();
    await altSaved;
    await expect(alt).toHaveClass(/border-green-400/);
    await expect(alt).not.toHaveAttribute("aria-invalid", "true");
    await page.reload();
    await page.getByRole("button", { name: "Действия с фото" }).click();
    await expect(page.getByPlaceholder("alt-текст")).toHaveValue(altText);

    // setItemStatus: черновик → архив и обратно из списка предметов.
    await page.goto(`/admin/items?q=${encodeURIComponent(title)}`);
    const row = page.locator("tr", { hasText: title });
    const select = row.getByRole("combobox");
    await expect(select).toHaveValue("draft");
    // «Архив» и «Черновик» из списка спрашивают подтверждение (C-10).
    page.on("dialog", (d) => void d.accept());
    let saved = actionDone(page);
    await select.selectOption("archived");
    await saved;
    await expect(row.getByRole("alert")).toHaveCount(0);
    await page.reload();
    await expect(page.locator("tr", { hasText: title }).getByRole("combobox")).toHaveValue("archived");

    saved = actionDone(page);
    await page.locator("tr", { hasText: title }).getByRole("combobox").selectOption("draft");
    await saved;
    await page.reload();
    await expect(page.locator("tr", { hasText: title }).getByRole("combobox")).toHaveValue("draft");
  } finally {
    // Черновик и его файлы — прочь (deleteDraftItem), даже если тест упал посередине.
    await page.goto(editUrl);
    await page.getByRole("button", { name: "Удалить черновик" }).click();
    await page.getByRole("button", { name: "Да, удалить" }).click();
    await page.waitForURL(/\/admin\/items$/);
  }
});

test("заявка: заметка и статус сохраняются", async ({ page }) => {
  const inquiryId = crypto.randomUUID();
  const { error } = await intakeFixtureClient().from("inquiries").insert({
    id: inquiryId, type: "question", customer_name: "E2E заметка", phone: "+70000000000", source: "e2e",
  });
  expect(error).toBeNull();

  await loginAsOwner(page);
  await page.goto(`/admin/inquiries?type=question&id=${inquiryId}`);
  const card = page.locator(`[data-inquiry="${inquiryId}"]`);

  // updateInquiryNote: «Сохранено» только по ответу ok; после перезагрузки заметка на месте.
  const note = `перезвонить после 18:00 (e2e ${Date.now()})`;
  await card.locator("textarea").fill(note);
  await card.getByRole("button", { name: "Сохранить заметку" }).click();
  await expect(card.getByText("Сохранено")).toBeVisible();
  await expect(card.getByRole("alert")).toHaveCount(0);

  // updateInquiryStatus: «Новая» → «Отказ».
  const saved = actionDone(page);
  await card.getByRole("combobox").selectOption("lost");
  await saved;
  await expect(card.getByRole("alert")).toHaveCount(0);

  await page.reload();
  const fresh = page.locator(`[data-inquiry="${inquiryId}"]`);
  await expect(fresh.locator("textarea")).toHaveValue(note);
  await expect(fresh.getByRole("combobox")).toHaveValue("lost");
});

test("отзывы: создание, правка, удаление; сохранение в устаревшей вкладке — «Отзыв не найден»", async ({ page, context }) => {
  const name = `E2E Отзыв ${Date.now()}`;
  await loginAsOwner(page);
  await page.goto("/admin/testimonials");

  // createTestimonial — без публикации: витрина не меняется.
  await page.locator('input[name="author_name"]').fill(name);
  await page.locator('textarea[name="text_ru"]').fill("Первая версия текста отзыва для проверки.");
  await page.locator('input[name="source"]').fill("e2e");
  await page.getByRole("button", { name: "Добавить" }).click();
  const row = (p: import("@playwright/test").Page) => p.locator("li", { has: p.locator(`input[value="${name}"]`) });
  await expect(row(page)).toBeVisible();

  // updateTestimonial: после перезагрузки новый текст на месте.
  const text = "Вторая версия текста отзыва, сохранённая e2e.";
  await row(page).locator("textarea").fill(text);
  await row(page).getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(row(page).getByText("Сохранено")).toBeVisible();
  await page.reload();
  await expect(row(page).locator("textarea")).toHaveValue(text);

  // Вторая вкладка того же владельца — со старым списком.
  const stale = await context.newPage();
  await stale.goto("/admin/testimonials");
  await expect(row(stale)).toBeVisible();

  // deleteTestimonial в первой вкладке.
  page.once("dialog", (d) => d.accept());
  await row(page).getByRole("button", { name: "Удалить" }).click();
  await expect(row(page)).toHaveCount(0);
  await page.reload();
  await expect(row(page)).toHaveCount(0);

  // Устаревшая вкладка: update задел 0 строк — не «Сохранено», а «не найден».
  await row(stale).getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(row(stale).getByRole("alert")).toHaveText("Отзыв не найден — обновите страницу.");
  await expect(row(stale).getByText("Сохранено")).toHaveCount(0);
  await stale.close();
});

test("журнал: обложка ставится и убирается", async ({ page }) => {
  const slug = `e2e-oblozhka-${Date.now()}`;
  await loginAsOwner(page);
  await page.goto("/admin/journal/new");
  await page.getByLabel("Заголовок", { exact: true }).fill("E2E обложка статьи");
  await page.getByLabel("Адрес (slug)").fill(slug);
  await page.getByLabel("Текст").fill("Текст статьи для проверки обложки.");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.waitForURL(/\/admin\/journal\/[0-9a-f-]+\/edit$/);

  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 90;
    c.getContext("2d")!.fillRect(0, 0, 160, 90);
    return c.toDataURL("image/png").split(",")[1];
  });
  const cover = page.locator("section", { has: page.getByRole("heading", { name: "Обложка" }) });
  // setJournalCover(путь): после перезагрузки обложка на месте.
  await cover.locator('input[type="file"]').setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(cover.getByRole("button", { name: "Убрать" })).toBeVisible();
  await expect(cover.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(cover.getByRole("button", { name: "Убрать" })).toBeVisible();
  await expect(cover.locator("img")).toHaveCount(1);

  // setJournalCover(null): обложка снята и после перезагрузки.
  page.once("dialog", (d) => d.accept());
  await cover.getByRole("button", { name: "Убрать" }).click();
  await expect(cover.getByText("Своей обложки нет")).toBeVisible();
  await page.reload();
  await expect(cover.getByText("Своей обложки нет")).toBeVisible();
  await expect(cover.locator("img")).toHaveCount(0);
});

/** Поле формы предмета по имени. */
const field = (page: import("@playwright/test").Page, name: string) => page.locator(`[name="${name}"]`).first();

/** Черновик предмета через форму «Новый предмет»; возвращает адрес редактора. */
async function createDraft(page: import("@playwright/test").Page, title: string, slug = ""): Promise<string> {
  await page.goto("/admin/items/new");
  await field(page, "title_ru").fill(title);
  if (slug) await field(page, "slug").fill(slug);
  await expect(field(page, "status")).toHaveValue("draft");
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Создать черновик" }).click();
  await page.waitForURL(/\/admin\/items\/[0-9a-f-]+\/edit$/);
  await expect(field(page, "expected_updated_at")).not.toHaveValue("");
  await expect(page.locator('input[type="file"]')).toHaveCount(1);
  return page.url();
}

/** Вернуть предмет в черновик и удалить его (deleteDraftItem) — даже если тест упал посередине. */
async function removeDraft(page: import("@playwright/test").Page, editUrl: string): Promise<void> {
  await page.goto(editUrl);
  if ((await field(page, "status").inputValue()) !== "draft") {
    await field(page, "status").selectOption("draft");
    const done = actionDone(page);
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await done;
    await page.reload();
  }
  await page.getByRole("button", { name: "Удалить черновик" }).click();
  await page.getByRole("button", { name: "Да, удалить" }).click();
  await page.waitForURL(/\/admin\/items$/);
}

test("предмет: после «Сохранено» списки показывают сохранённое, второе сохранение его не откатывает (C-01)", async ({ page }) => {
  await loginAsOwner(page);
  const editUrl = await createDraft(page, `e2e-списки-${Date.now()}`);
  try {
    const category = await field(page, "category_id").locator("option").nth(1).getAttribute("value");
    expect(category).toBeTruthy();
    // Отмена публикации оставляет предмет черновиком в БД.
    let question = "";
    page.once("dialog", (d) => {
      question = d.message();
      void d.dismiss();
    });
    await field(page, "status").selectOption("in_stock");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    expect(question).toContain("Опубликовать на витрине");
    await expect(page.getByRole("button", { name: "Удалить черновик" })).toBeVisible();

    // «Архив», а не «В наличии»: предмет не появляется в каталоге, который читают спеки витрины.
    await field(page, "status").selectOption("archived");
    await field(page, "category_id").selectOption(category!);
    await page.getByRole("tab", { name: "Характеристики" }).click();
    await field(page, "condition").selectOption("good");
    await page.getByText("Указать цену", { exact: true }).click();
    await field(page, "price").fill("120");
    await field(page, "currency").selectOption("EUR");
    let done = actionDone(page);
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await done;
    // «Сохранено» появляется только вместе с сохранённой строкой (форма уже перемонтирована и снова
    // открыта для ввода) — дальше можно печатать: ввод не сотрётся (п. 12 W2-A).
    await expect(page.getByRole("status")).toHaveText("Сохранено.");
    await expect(field(page, "subtitle_ru")).toBeEnabled();
    const expectSaved = async () => {
      await expect(field(page, "status")).toHaveValue("archived");
      await expect(field(page, "category_id")).toHaveValue(category!);
      await expect(field(page, "condition")).toHaveValue("good");
      await expect(field(page, "currency")).toHaveValue("EUR");
      await expect(field(page, "price")).toHaveValue("120");
    };
    await expectSaved();

    // Опечатка в тексте и повторное «Сохранить» не возвращают старые значения списков.
    await page.getByRole("tab", { name: "Основное" }).click();
    await field(page, "subtitle_ru").fill("Подзаголовок e2e");
    done = actionDone(page);
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await done;
    await expect(page.getByText(/^Сохранено/)).toBeVisible();
    await expectSaved();
    await page.reload();
    await expectSaved();
    await expect(field(page, "subtitle_ru")).toHaveValue("Подзаголовок e2e");
  } finally {
    await removeDraft(page, editUrl);
  }
});

test("предмет: ошибка на сервере не стирает введённое (C-02)", async ({ page }) => {
  await loginAsOwner(page);
  await page.goto("/admin/items/new");
  const ts = Date.now();
  const text: Record<string, string> = {
    title_ru: `e2e-ошибка-${ts}`,
    subtitle_ru: "Подзаголовок",
    slug: `e2e-oshibka-${ts}`,
    description_ru: "Описание предмета для проверки формы.",
    provenance_ru: "Частное собрание",
    year_made_text: "около 1880",
    year_made_from: "1870",
    year_made_to: "1890",
    condition_note_ru: "Мелкие потёртости.",
    length_mm: "110",
    width_mm: "120",
    height_mm: "130",
    depth_mm: "140",
    diameter_mm: "150",
    weight_g: "1600",
    // Отрицательную цену отвергает сервер. При «По запросу» цена не отправляется.
    price: "-1",
    seo_title: "SEO заголовок",
    seo_description: "SEO описание",
  };
  const selects: Record<string, string> = { condition: "good", currency: "USD", status: "draft" };
  for (const name of ["category_id", "era_id", "maker_id"]) {
    const v = await field(page, name).locator("option").nth(1).getAttribute("value");
    if (v) selects[name] = v;
  }
  for (const name of ["title_ru", "subtitle_ru", "slug", "description_ru", "provenance_ru"]) {
    await field(page, name).fill(text[name]);
  }
  for (const name of ["category_id", "maker_id"]) {
    if (selects[name]) await field(page, name).selectOption(selects[name]);
  }
  await page.getByRole("tab", { name: "Характеристики" }).click();
  for (const name of ["year_made_text", "year_made_from", "year_made_to", "condition_note_ru",
    "length_mm", "width_mm", "height_mm", "depth_mm", "diameter_mm", "weight_g"]) {
    await field(page, name).fill(text[name]);
  }
  if (selects.era_id) await field(page, "era_id").selectOption(selects.era_id);
  await field(page, "condition").selectOption(selects.condition);
  const material = page.locator('input[name="material_ids"]').first();
  const technique = page.locator('input[name="technique_ids"]').first();
  await material.check();
  await technique.check();
  await page.getByRole("tab", { name: "SEO" }).click();
  await field(page, "seo_title").fill(text.seo_title);
  await field(page, "seo_description").fill(text.seo_description);
  await field(page, "is_featured").check();
  await expect(field(page, "price_on_request")).toBeChecked();
  await page.getByText("Указать цену", { exact: true }).click();
  await field(page, "price").fill(text.price);
  await field(page, "currency").selectOption(selects.currency);

  const done = actionDone(page);
  await page.getByRole("button", { name: "Создать черновик" }).click();
  await done;
  await expect(page.locator("#price-error")).toContainText("Цена: число от 0,01");
  await expect(field(page, "price")).toBeFocused();
  await expect(page).toHaveURL(/\/admin\/items\/new$/);

  for (const [name, value] of Object.entries(text)) await expect(field(page, name), name).toHaveValue(value);
  for (const [name, value] of Object.entries(selects)) await expect(field(page, name), name).toHaveValue(value);
  await expect(material).toBeChecked();
  await expect(technique).toBeChecked();
  await expect(field(page, "is_featured")).toBeChecked();
  await expect(field(page, "price_on_request")).not.toBeChecked();
  // Ошибка — у самого поля: оно помечено и связано с текстом ошибки.
  await expect(field(page, "price")).toHaveAttribute("aria-invalid", "true");
});

test("адрес (slug): кириллица и пробелы становятся латиницей, «..» и «/» не проходят (C-04, D-04)", async ({ page }) => {
  const ts = Date.now();
  await loginAsOwner(page);
  // Предмет: «Ваза Мейсен …» → vaza-meisen-…; «e2e/../…» → e2e-….
  const editUrl = await createDraft(page, `e2e-адрес-${ts}`, `Ваза Мейсен ${ts}`);
  try {
    await expect(field(page, "slug")).toHaveValue(`vaza-meisen-${ts}`);
    await field(page, "slug").fill(`e2e/../${ts}`);
    const done = actionDone(page);
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await done;
    await expect(page.getByText(/^Сохранено/)).toBeVisible();
    await expect(field(page, "slug")).toHaveValue(`e2e-${ts}`);
    await page.reload();
    await expect(field(page, "slug")).toHaveValue(`e2e-${ts}`);
  } finally {
    await removeDraft(page, editUrl);
  }

  // Справочник: эпоха с адресом «Ваза Мейсен …» — лендинг /era/vaza-meisen-… отвечает 200.
  page.on("dialog", (d) => d.accept());
  await page.goto("/admin/taxonomy");
  const eras = page.locator("section", { has: page.getByRole("heading", { name: "Эпохи" }) });
  const name = `e2e эпоха ${ts}`;
  await eras.getByLabel("Новое значение: Эпохи").fill(name);
  await eras.getByRole("button", { name: "Добавить" }).click();
  const term = eras.locator("[data-term]", { has: page.locator(`input[value="${name}"]`) });
  await expect(term).toBeVisible();
  try {
    await term.getByTitle("Подробнее").click();
    await term.getByLabel("slug (ЧПУ)").fill(`Ваза Мейсен ${ts}`);
    await term.getByRole("button", { name: "Сохранить", exact: true }).click();
    const saved = eras.locator(`[data-term="eras:vaza-meisen-${ts}"]`);
    await expect(saved).toBeVisible();
    // data-term берётся из props; поле адреса — из состояния строки: после сохранения строка
    // смонтирована заново и показывает сохранённый адрес, а не введённую кириллицу.
    await saved.getByTitle("Подробнее").click();
    await expect(saved.getByLabel("slug (ЧПУ)")).toHaveValue(`vaza-meisen-${ts}`);
    expect((await page.request.get(`/era/vaza-meisen-${ts}`)).status()).toBe(200);
  } finally {
    await page.goto("/admin/taxonomy");
    const row = eras.locator("[data-term]", { has: page.locator(`input[value="${name}"]`) });
    await row.getByTitle("Удалить").click();
    await expect(row).toHaveCount(0);
  }
});

test("журнал: смена обложки не стирает несохранённый ввод; после сохранения — сохранённое", async ({ page }) => {
  const ts = Date.now();
  await loginAsOwner(page);
  await page.goto("/admin/journal/new");
  await page.getByLabel("Заголовок", { exact: true }).fill(`E2E ввод и обложка ${ts}`);
  // Кириллица в адресе статьи становится латиницей (общее правило адреса).
  await page.getByLabel("Адрес (slug)").fill(`Статья Обложка ${ts}`);
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.waitForURL(/\/admin\/journal\/[0-9a-f-]+\/edit$/);
  await expect(page.getByLabel("Адрес (slug)")).toHaveValue(`statya-oblozhka-${ts}`);

  // Несохранённые правки, затем обложка: setJournalCover меняет updated_at и обновляет страницу.
  const title = page.getByLabel("Заголовок", { exact: true });
  const featured = page.getByLabel("В «Топе журнала» на главной");
  await title.fill(`Несохранённый заголовок ${ts}`);
  await featured.check();
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 90;
    c.getContext("2d")!.fillRect(0, 0, 160, 90);
    return c.toDataURL("image/png").split(",")[1];
  });
  const cover = page.locator("section", { has: page.getByRole("heading", { name: "Обложка" }) });
  await cover.locator('input[type="file"]').setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(cover.getByRole("button", { name: "Убрать" })).toBeVisible();
  await expect(cover.locator("img")).toHaveCount(1);
  await expect(title).toHaveValue(`Несохранённый заголовок ${ts}`);
  await expect(featured).toBeChecked();

  // Настоящее сохранение: форма показывает сохранённое (адрес — уже латиницей) и без перезагрузки.
  await page.getByLabel("Адрес (slug)").fill(`Вторая Версия ${ts}`);
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Сохранено");
  await expect(page.getByLabel("Адрес (slug)")).toHaveValue(`vtoraya-versiya-${ts}`);
  await expect(title).toHaveValue(`Несохранённый заголовок ${ts}`);
  await expect(featured).toBeChecked();
  await page.reload();
  await expect(page.getByLabel("Адрес (slug)")).toHaveValue(`vtoraya-versiya-${ts}`);
  await expect(page.getByLabel("Заголовок", { exact: true })).toHaveValue(`Несохранённый заголовок ${ts}`);
  await expect(page.getByLabel("В «Топе журнала» на главной")).toBeChecked();
});

/** Картинка PNG из холста страницы (base64) — для загрузки фото в тестах. */
async function canvasPng(page: import("@playwright/test").Page, w = 40, h = 30): Promise<Buffer> {
  const b64 = await page.evaluate(
    ([cw, ch]) => {
      const c = document.createElement("canvas");
      c.width = cw;
      c.height = ch;
      c.getContext("2d")!.fillRect(0, 0, cw, ch);
      return c.toDataURL("image/png").split(",")[1];
    },
    [w, h],
  );
  return Buffer.from(b64, "base64");
}

test("телефон: «Выйти» и «← На сайт» на виду в шапке админки (C-06)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsOwner(page);
  for (const path of ["/admin", "/admin/items", "/admin/taxonomy"]) {
    await page.goto(path);
    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "← На сайт" }), path).toBeInViewport();
    await expect(header.getByRole("button", { name: "Выйти" }), path).toBeInViewport();
  }
  await page.locator("header").getByRole("button", { name: "Выйти" }).click();
  await page.waitForURL((u) => u.pathname === "/login");
  await page.goto("/admin");
  await page.waitForURL((u) => u.pathname === "/login");
});

test("телефон: сетка предметов без боковой прокрутки, статус и «Редактировать» достижимы (C-07)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsOwner(page);
  await page.goto("/admin/items");
  const wrap = page.locator("[data-items-table]");
  await expect(wrap).toBeVisible();
  await expect(wrap).toHaveAttribute("data-view", "grid");
  expect(await wrap.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const row = wrap.locator("tbody tr").first();
  await expect(row.getByRole("link", { name: "Редактировать" })).toBeInViewport();
  await expect(row.getByRole("combobox")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true);
  await row.getByRole("link", { name: "Редактировать" }).click();
  await page.waitForURL((u) => u.pathname.endsWith("/edit") && !!u.searchParams.get("from"));
  await page.getByRole("link", { name: "Назад", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/items#item-/);
  await expect(row).toBeInViewport();
  await page.getByRole("link", { name: "Список", exact: true }).click();
  await expect(wrap).toHaveAttribute("data-view", "list");
  await expect(row.getByRole("combobox")).toBeVisible();
  expect(await wrap.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("подтверждение: удаление фото и «Архив» / «Черновик» из списка (C-10)", async ({ page }) => {
  await loginAsOwner(page);
  const title = `e2e-подтверждение-${Date.now()}`;
  const editUrl = await createDraft(page, title);
  try {
    const png = await canvasPng(page);
    await page.locator('input[type="file"]').setInputFiles({ name: "one.png", mimeType: "image/png", buffer: png });
    const thumb = page.locator("[data-image-size]");
    await expect(thumb).toHaveCount(1);

    await page.getByRole("button", { name: "Действия с фото" }).click();
    // «Отмена» — фото остаётся и после перезагрузки.
    let asked = "";
    page.once("dialog", (d) => {
      asked = d.message();
      void d.dismiss();
    });
    await page.getByRole("button", { name: "Удалить фото 1" }).click();
    expect(asked).toContain("Удалить фото");
    await page.reload();
    await expect(thumb).toHaveCount(1);

    await page.getByRole("button", { name: "Действия с фото" }).click();
    // «ОК» — фото удалено.
    page.once("dialog", (d) => void d.accept());
    await page.getByRole("button", { name: "Удалить фото 1" }).click();
    await expect(thumb).toHaveCount(0);

    // Быстрый статус: «В наличии» → «Архив» спрашивает; «Отмена» оставляет прежний статус.
    await page.goto(`/admin/items?q=${encodeURIComponent(title)}`);
    const select = page.locator("tr", { hasText: title }).getByRole("combobox");
    await expect(select).toHaveValue("draft");
    asked = "";
    page.once("dialog", (d) => {
      asked = d.message();
      void d.dismiss();
    });
    await select.selectOption("archived");
    expect(asked).toContain("Архив");
    await expect(select).toHaveValue("draft");
    await page.reload();
    await expect(page.locator("tr", { hasText: title }).getByRole("combobox")).toHaveValue("draft");

    // «ОК» — архив; обратно в «Черновик» — тоже с вопросом. Безвредные смены (в наличии, резерв,
    // продано) без вопроса — юнит-тест: здесь они вывели бы предмет на витрину посреди прогона.
    page.once("dialog", (d) => void d.accept());
    let saved = actionDone(page);
    await page.locator("tr", { hasText: title }).getByRole("combobox").selectOption("archived");
    await saved;
    await page.reload();
    await expect(page.locator("tr", { hasText: title }).getByRole("combobox")).toHaveValue("archived");
    asked = "";
    page.once("dialog", (d) => {
      asked = d.message();
      void d.accept();
    });
    saved = actionDone(page);
    await page.locator("tr", { hasText: title }).getByRole("combobox").selectOption("draft");
    await saved;
    expect(asked).toContain("Черновик");
    await page.reload();
    await expect(page.locator("tr", { hasText: title }).getByRole("combobox")).toHaveValue("draft");
  } finally {
    await removeDraft(page, editUrl);
  }
});

test("фото и обложка: загрузка доступна с клавиатуры, фокус виден (C-09)", async ({ page }) => {
  await loginAsOwner(page);
  const editUrl = await createDraft(page, `e2e-клавиатура-${Date.now()}`);
  try {
    const input = page.locator('input[type="file"]');
    await input.focus();
    await expect(input).toBeFocused();
    expect(await input.evaluate((el) => getComputedStyle(el).display)).not.toBe("none");
    // Tab с предыдущего элемента приходит в поле загрузки.
    await page.getByRole("heading", { name: /Фотографии/ }).click();
    let reached = false;
    for (let i = 0; i < 5 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await input.evaluate((el) => el === document.activeElement);
    }
    expect(reached, "Tab доходит до «+ Добавить фото»").toBe(true);
    const ring = await page.locator("label", { has: input }).evaluate((el) => getComputedStyle(el).boxShadow);
    expect(ring, "видимое кольцо фокуса").not.toBe("none");
  } finally {
    await removeDraft(page, editUrl);
  }
});

test("нет роли админа: понятное сообщение и «Выйти», адрес возврата сохраняется (C-15)", async ({ page }) => {
  await page.goto("/admin/inquiries?type=question");
  await page.waitForURL((u) => u.pathname === "/login");
  // Фильтры страницы остаются в адресе возврата (фикс 1, п. 6).
  expect(new URL(page.url()).searchParams.get("next")).toBe("/admin/inquiries?type=question");
  await page.locator('input[name="email"]').fill(VIEWER.email);
  await page.locator('input[name="password"]').fill(VIEWER.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await page.waitForURL((u) => u.pathname === "/admin/inquiries" && u.search === "?type=question");
  await expect(page.getByRole("heading", { name: "У этой учётной записи нет доступа к админке" })).toBeVisible();
  await expect(page.getByText(VIEWER.email)).toBeVisible();
  // Ни меню, ни данных админки.
  await expect(page.getByRole("link", { name: "Заявки" })).toHaveCount(0);
  // Сырой HTML и RSC-ответ страниц без роли — без данных и разметки админки (фикс 1, п. 1): страница
  // рендерится параллельно с layout и иначе ушла бы в ответ целиком.
  for (const path of ["/admin", "/admin/items", "/admin/taxonomy", "/admin/inquiries", "/admin/items/new"]) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    expect(html, path).toContain("У этой учётной записи нет доступа к админке");
    expect(html, path).not.toMatch(/\/admin\/items\/[0-9a-f-]{36}\/edit/);
    expect(html, path).not.toContain("data-items-table");
    expect(html, path).not.toContain("data-term=");
    expect(html, path).not.toContain("intro_ru"); // строки справочников в props редактора
    expect(html, path).not.toContain("Всего предметов");
    expect(html, path).not.toContain("data-inquiry");
    expect(html, path).not.toContain('name="title_ru"');
    const rsc = await (await page.request.get(path, { headers: { RSC: "1" } })).text();
    expect(rsc, `${path} RSC`).not.toMatch(/\/admin\/items\/[0-9a-f-]{36}\/edit/);
    expect(rsc, `${path} RSC`).not.toContain("intro_ru");
    expect(rsc, `${path} RSC`).not.toContain("Всего предметов");
  }
  const edit = await page.request.get("/admin/items/00000000-0000-4000-8000-000000000000/edit");
  expect(edit.status(), "одинаковый ответ на всех страницах").toBe(200);

  await page.getByRole("button", { name: "Выйти" }).click();
  await page.waitForURL((u) => u.pathname === "/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe("/admin/inquiries?type=question");
});

test("404 в админке: меню на месте, текст админки (C-16)", async ({ page }) => {
  await loginAsOwner(page);
  for (const path of ["/admin/items/00000000-0000-4000-8000-000000000000/edit", "/admin/net-takoj-stranicy"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { name: "Запись не найдена" }), path).toBeVisible();
    await expect(page.getByRole("link", { name: "Предметы" }).first(), path).toBeVisible();
    await expect(page.getByText("Возможно, предмет продан"), path).toHaveCount(0);
  }
});

test("новая категория скрыта и последняя; видимость переключается в справочнике (C-11)", async ({ page }) => {
  await loginAsOwner(page);
  page.on("dialog", (d) => void d.accept());
  await page.goto("/admin/taxonomy");
  const categories = page.locator("section", { has: page.getByRole("heading", { name: "Категории" }) });
  const name = `E2E Раздел ${Date.now()}`;
  await categories.getByLabel("Новое значение: Категории").fill(name);
  await categories.getByRole("button", { name: "Добавить" }).click();
  const created = categories.locator("[data-term]", { has: page.locator(`input[value="${name}"]`) });
  await expect(created).toBeVisible();
  // Последняя в списке и не на витрине.
  await expect(categories.locator("[data-term]").last()).toHaveAttribute("data-term", (await created.getAttribute("data-term"))!);
  const slug = (await created.getAttribute("data-term"))!.split(":")[1];
  try {
    await created.getByRole("button", { name: `Подробнее: ${name}` }).click();
    const visible = created.getByLabel("Показывать на витрине");
    await expect(visible).not.toBeChecked();
    const home = await page.request.get("/");
    expect(await home.text()).not.toContain(`/category/${slug}"`);
    // Включаем — раздел на главной и в подвале; выключаем обратно.
    await visible.check();
    await created.getByRole("button", { name: "Сохранить" }).click();
    // После сохранения запись закрывается — ждём этого (пока идёт сохранение, «Подробнее» недоступна,
    // а раскрытая запись переживает перемонтаж строки: см. фикс 1 W2-A).
    const fresh = categories.locator(`[data-term="categories:${slug}"]`);
    await expect(fresh.getByLabel("Показывать на витрине")).toBeHidden();
    await fresh.getByRole("button", { name: `Подробнее: ${name}` }).click();
    await expect(fresh.getByLabel("Показывать на витрине")).toBeChecked();
    await expect.poll(async () => (await (await page.request.get("/")).text()).includes(`/category/${slug}"`)).toBe(true);
  } finally {
    await page.goto("/admin/taxonomy");
    await categories.locator(`[data-term="categories:${slug}"]`).getByTitle("Удалить").click();
    await expect(categories.locator(`[data-term="categories:${slug}"]`)).toHaveCount(0);
  }
});

test("предметы: фильтр «Архив» (C-12)", async ({ page }) => {
  await loginAsOwner(page);
  await page.goto("/admin/items");
  await page.getByRole("link", { name: "Архив", exact: true }).click();
  await expect(page).toHaveURL(/status=archived/);
  await expect(page.getByRole("link", { name: "Архив", exact: true })).toHaveAttribute("aria-current", "page");
});

test("телефон — черновик, фильтр без фото, возврат из редактора и сохранение ввода при отказе от ухода", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loginAsOwner(page);
  const title = "Тест мобильной карточки " + Date.now();
  const url = await createDraft(page, title);
  try {
    await page.goto("/admin");
    await page.getByRole("link", { name: /Предметы без фото/ }).click();
    await expect(page).toHaveURL(/task=photo/);
    const search = page.getByRole("searchbox", { name: "Поиск предметов по названию" });
    await search.fill(title);
    await search.press("Enter");
    await expect(page.locator("[data-items-table] tbody tr")).toHaveCount(1);
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await field(page, "description_ru").fill("Текст с телефона");
    const back = page.getByRole("link", { name: "Назад", exact: true });
    page.once("dialog", (dialog) => dialog.dismiss());
    await back.click();
    await expect(field(page, "description_ru")).toHaveValue("Текст с телефона");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Сохранено.");
    await back.click();
    await expect(search).toHaveValue(title);
    expect(new URL(page.url()).searchParams.get("task")).toBe("photo");
  } finally {
    await removeDraft(page, url);
  }
});
