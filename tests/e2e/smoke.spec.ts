import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { firstItemPath, firstJournalPath, landingCounts, searchableTerm } from "./helpers";

test("home renders hero, nav and item cards", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Предметы с историей");
  await expect(page.getByRole("link", { name: "Коллекционеру", exact: true }).first()).toBeVisible();
  // at least a few item cards link to item pages
  await expect(page.locator('a[href^="/item/"]').first()).toBeVisible();
  const count = await page.locator('a[href^="/item/"]').count();
  expect(count).toBeGreaterThanOrEqual(4);
  const arrivals = page.locator("section").filter({ has: page.getByRole("heading", { name: "Новые поступления", exact: true }) });
  await expect(arrivals.locator('a[href^="/item/"]')).toHaveCount(6);
});

test("catalog lists items", async ({ page }) => {
  await page.goto("/catalog");
  await expect(page.getByRole("heading", { name: "Каталог" })).toBeVisible();
  const count = await page.locator('a[href^="/item/"]').count();
  expect(count).toBeGreaterThan(5);
});

test("item page has price and valid Product JSON-LD", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const joined = blocks.join("\n");
  expect(joined).toContain('"Product"');
  expect(joined).toContain('"BreadcrumbList"');
});

test("item page: one <title> with the brand once, meta description 120–160, Product matches visible availability", async ({ page }) => {
  const path = await firstItemPath(page);
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const titles = await page.locator("title:not(svg title)").allTextContents();
  expect(titles).toHaveLength(1);
  expect(titles[0]).toMatch(/ — RELIQUA$/);
  expect(titles[0].match(/RELIQUA/g)).toHaveLength(1);

  const descriptions = page.locator('meta[name="description"]');
  await expect(descriptions).toHaveCount(1);
  const description = (await descriptions.getAttribute("content")) ?? "";
  // Описания снимка длинные: 120–160 символов, обрезка по слову, без цены и «магазина».
  expect(description.length).toBeGreaterThanOrEqual(120);
  expect(description.length).toBeLessThanOrEqual(160);
  expect(description).not.toMatch(/магазин|доставк|₽/i);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description);
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute("content", description);

  const products = (await page.locator('script[type="application/ld+json"]').allTextContents())
    .map((t) => JSON.parse(t) as Record<string, unknown>)
    .filter((ld) => ld["@type"] === "Product");
  expect(products).toHaveLength(1);
  const product = products[0];
  if (await page.locator("#item-cta").getByRole("button", { name: "Приобрести", exact: true }).count()) {
    expect(product.offers).toMatchObject({
      "@type": "Offer", url: product.url, availability: "https://schema.org/InStock",
      price: expect.any(Number), priceCurrency: expect.stringMatching(/^(RUB|USD|EUR)$/),
    });
  } else {
    expect(product).not.toHaveProperty("offers");
  }
  expect(product).not.toHaveProperty("sku");
  expect(product).not.toHaveProperty("releaseDate");
  expect(String(product.description ?? "").length).toBeGreaterThan(0);
  expect(product.url).toBe(new URL(path, page.url()).href);
  expect(product["@id"]).toBe(`${product.url}#product`);
});

test("journal article title carries the brand exactly once", async ({ page }) => {
  await page.goto(await firstJournalPath(page));
  const titles = await page.locator("title:not(svg title)").allTextContents();
  expect(titles).toHaveLength(1);
  expect(titles[0]).toMatch(/ — RELIQUA$/);
  expect(titles[0].match(/RELIQUA/g)).toHaveLength(1);
});

test("brands index includes storefront brands and reference factories without duplicates", async ({ page }) => {
  await page.goto("/brands");
  await expect(page.getByRole("heading", { name: "Мануфактуры и мастера", exact: true })).toBeVisible();
  const links = await page.locator('main article a[href^="/maker/"]').count();
  expect(links).toBe(20);
  await expect(page.locator('main a[href="/marki/kpm"]')).toBeVisible();
  await expect(page.locator('main a[href="/maker/meissen"]')).toHaveCount(1);
});

test("collector hub connects all four sections and searches knowledge without item results", async ({ page }) => {
  await page.goto("/collectors");
  const nav = page.getByRole("navigation", { name: "Разделы для коллекционера", exact: true });
  for (const href of ["/brands", "/marki", "/slovar", "/journal"]) {
    await expect(nav.locator(`a[href="${href}"]`)).toBeVisible();
  }
  const form = page.getByRole("search", { name: "Поиск для коллекционера" });
  await form.getByRole("searchbox").fill("Meissen");
  await form.getByRole("button", { name: "Найти", exact: true }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("scope")).toBe("knowledge");
  await expect(page.locator('main a[href="/maker/meissen"]')).toBeVisible();
  await expect(page.locator('main a[href^="/item/"]')).toHaveCount(0);
});

test("brand directory search keeps the query in the URL", async ({ page }) => {
  await page.goto("/brands");
  const form = page.getByRole("search", { name: "Поиск по брендам" });
  await form.getByRole("searchbox").fill("meissen");
  await form.getByRole("button").click();
  await expect(page).toHaveURL(/\/brands\?q=meissen$/);
  await expect(page.locator('main a[href="/maker/meissen"]')).toBeVisible();
  await expect(page.locator('main a[href="/maker/faberge"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("поиск в словаре сохраняет запрос и позволяет вернуться к списку", async ({ page }) => {
  await page.goto("/slovar");
  const form = page.getByRole("search", { name: "Поиск по словарю" });
  await form.getByRole("searchbox").fill("кобальт");
  await form.getByRole("button").click();
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("кобальт");
  await expect(form.getByRole("searchbox")).toHaveValue("кобальт");
  await form.getByRole("link", { name: "Сбросить" }).click();
  await expect(page).toHaveURL(/\/slovar$/);
  await expect(form.getByRole("searchbox")).toHaveValue("");
});

test("определитель марок очищает все поля до и после поиска", async ({ page }) => {
  await page.goto("/marki");
  const form = page.getByRole("search", { name: "Определитель марок" });
  const options = { country: "germaniya", color: "blue", motif: "crown", type: "stamp" };
  const fill = async () => {
    await form.getByRole("searchbox").fill("Bavaria");
    for (const [name, value] of Object.entries(options)) {
      await form.locator(`select[name="${name}"]`).selectOption(value);
    }
    await form.getByRole("spinbutton").fill("1900");
  };
  const expectEmpty = async () => {
    await expect(form.getByRole("searchbox")).toHaveValue("");
    await expect(form.getByRole("spinbutton")).toHaveValue("");
    for (const name of Object.keys(options)) await expect(form.locator(`select[name="${name}"]`)).toHaveValue("");
  };
  await fill();
  await form.getByRole("button", { name: "Сбросить" }).click();
  await expectEmpty();
  await fill();
  await form.getByRole("button", { name: "Показать клейма" }).click();
  await expect(page.getByRole("heading", { name: /Корона/, level: 1 })).toBeVisible();
  expect(Object.fromEntries(new URL(page.url()).searchParams))
    .toMatchObject({ q: "Bavaria", ...options, year: "1900" });
  await form.getByRole("link", { name: "Сбросить" }).click();
  await expect(page).toHaveURL(/\/marki$/);
  await expectEmpty();
});

test("brand page renders story and Brand JSON-LD", async ({ page }) => {
  await page.goto("/maker/faberge");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Фаберже");
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
  expect(ld).toContain('"Brand"');
  await expect(page.getByText("1842", { exact: false }).first()).toBeVisible();
});

test("search returns results and lets the visitor refine the query inline", async ({ page }) => {
  const term = await searchableTerm(page);
  await page.goto(`/search?q=${encodeURIComponent(term)}`);
  await expect(page.locator('a[href^="/item/"]').first()).toBeVisible();
  const form = page.getByRole("search", { name: "Поиск по сайту" });
  const query = form.getByLabel("Поисковый запрос");
  await expect(query).toHaveValue(term);
  await query.fill("гжель");
  await form.getByRole("button", { name: "Найти", exact: true }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("гжель");
  await expect(query).toHaveValue("гжель");
  await expect(page.locator('a[href^="/journal/"]').first()).toBeVisible();
});

test("«Приобрести» puts the item in the cart and opens оформление", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.getByRole("button", { name: /^(Запросить стоимость|Приобрести)$/ }).click();
  await page.waitForURL("**/cart");
  await expect(page.locator('a[href^="/item/"]').first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Выбранные предметы" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Запросить стоимость|Отправить заявку)$/ })).toBeVisible();
});

test("site search keeps keyboard focus and restores it after Escape or close", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.goto("/");
  const previousOverflow = await page.evaluate(() => document.body.style.overflow);
  const trigger = page.getByRole("button", { name: "Поиск по сайту", exact: true });
  const dialog = page.getByRole("dialog", { name: "Поиск по сайту", exact: true });
  await trigger.click();
  const query = dialog.getByLabel("Поисковый запрос");
  const close = dialog.getByRole("button", { name: "Закрыть поиск" });
  await expect(query).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(query).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(previousOverflow);

  await trigger.click();
  await expect(query).toBeFocused();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(previousOverflow);
});

test("site search: header overlay finds items and journal posts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Поиск по сайту" }).click();
  await page.getByLabel("Поисковый запрос").fill("гжель");
  await page.getByLabel("Поисковый запрос").press("Enter");
  await page.waitForURL("**/search?q=*");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("гжель");
  await expect(page.locator('a[href^="/journal/"]').first()).toBeVisible();
});

test("admin is gated to the login page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});

test("robots.txt and sitemap.xml are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  const robotsTxt = await robots.text();
  expect(robotsTxt).toContain("Disallow: /admin");
  expect(robotsTxt).toContain("Clean-param:");
  expect(robotsTxt).toContain("Sitemap:");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain("/item/");
  // Лендинги — только с предметами (в сиде у мастеров их нет; полная сверка — тест лендингов ниже).
  expect(xml).toContain("/category/");
});

test("old item address permanently redirects (308) to the current one", async ({ request }) => {
  const res = await request.get("/item/e2e-staryj-adres", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toMatch(/\/item\/[a-z0-9-]+$/);
});

for (const path of [
  "/item/net-takogo-predmeta-e2e",
  "/category/net-takogo-razdela-e2e",
  "/era/net-takoy-epohi-e2e",
  "/maker/net-takogo-mastera-e2e",
  "/journal/net-takoy-stati-e2e",
]) {
  test(`несуществующий ${path} → 404 и noindex`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("content") ?? ""));
    expect(robots.some((c) => c.includes("noindex"))).toBe(true);
    expect(robots.some((c) => /(^|,)\s*index\b/.test(c))).toBe(false);

    // Сырой HTML (без JS): ровно один robots, и он noindex.
    const raw = await page.request.get(path);
    expect(raw.status()).toBe(404);
    const tags = (await raw.text()).match(/<meta\s+name="robots"[^>]*>/g) ?? [];
    expect(tags).toHaveLength(1);
    expect(tags[0]).toContain("noindex");
  });
}

test("обратный слэш в адресе — 308 на адрес без него, не 500 и не дубль", async ({ request }) => {
  for (const [bad, good] of [
    ["/catalog%5C", "/catalog"],
    ["/catalog%5C%5C%5C", "/catalog"],
    ["/journal%5C", "/journal"],
  ]) {
    const res = await request.get(bad, { maxRedirects: 0 });
    expect(res.status(), bad).toBe(308);
    expect(new URL(res.headers()["location"], "http://localhost").pathname, bad).toBe(good);
  }
});

test("картинки: фото предметов — с домена сайта через /media, файлы сайта — через /_next/image", async ({ page, request }) => {
  await page.goto("/catalog");
  const srcset = (await page.locator('main .group img').first().getAttribute("srcset")) ?? "";
  test.skip(!srcset || srcset.includes("placeholder.svg"), "Storage не настроен — у карточек заглушка");
  expect(srcset).toContain("/media/w");
  expect(srcset).not.toContain("/storage/v1/");
  expect(srcset).not.toContain("/_next/image");

  await page.goto("/");
  const hero = (await page.locator('img[srcset*="hero-gallery"]').first().getAttribute("srcset")) ?? "";
  expect(hero).toContain("/_next/image?url=%2Fhero-gallery.jpg");

  const local = await request.get("/_next/image?url=%2Fhero-gallery.jpg&w=640&q=75");
  expect(local.status()).toBe(200);
  expect(local.headers()["content-type"]).toMatch(/^image\//);

  const remote = encodeURIComponent("https://abc.supabase.co/storage/v1/object/public/item-images/x.jpg");
  expect((await request.get(`/_next/image?url=${remote}&w=640&q=75`)).status()).toBe(400);
});

test("/media: неизвестный файл — 404, неверный адрес — 400, query — 308 без запроса в Storage", async ({ request }) => {
  const file = "items/00000000-0000-4000-8000-000000000000/00000000-0000-4000-8000-000000000000.jpg";
  expect((await request.get(`/media/w640/${file}`)).status()).toBe(404);
  expect((await request.get(`/media/w641/${file}`)).status()).toBe(400);
  for (const path of ["/media/w640/secrets/a/b.jpg", "/media/w640/items/a/b.svg", "/media/w640/items/a"]) {
    expect((await request.get(path)).status(), path).toBe(400);
  }
  const res = await request.get(`/media/w640/${file}?x=1`, { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toBe(`/media/w640/${file}`);
});

test("шрифты свои: заголовок и текст набраны загруженными гарнитурами, не запасными", async ({ page }) => {
  await page.goto("/");
  const r = await page.evaluate(async () => {
    await document.fonts.ready;
    const clean = (s: string) => s.replace(/["']/g, "").trim();
    const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => clean(f.family));
    const first = (el: Element) => clean(getComputedStyle(el).fontFamily.split(",")[0]);
    return { loaded, h1: first(document.querySelector("h1")!), body: first(document.body) };
  });
  for (const family of [r.h1, r.body]) {
    expect(family).not.toMatch(/Fallback/);
    expect(r.loaded).toContain(family);
  }
});

test("галерея: лайтбокс открывается, листается стрелками, Esc возвращает фокус на фото", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.locator('[data-slide="0"]').click();
  const box = page.locator("dialog[data-lightbox]");
  await expect(box).toBeVisible();
  await expect(box.getByRole("button", { name: "Закрыть просмотр" })).toBeFocused();
  const counter = box.getByText(/^Фото 1 из \d+$/);
  await expect(counter).toBeVisible();
  const total = Number((await counter.innerText()).split(" из ")[1]);
  if (total > 1) {
    await page.keyboard.press("ArrowRight");
    await expect(box.getByText(`Фото 2 из ${total}`)).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(page.locator(`[data-slide="${total > 1 ? 1 : 0}"]`)).toBeFocused();
});

test("«Поделиться»: ссылки Telegram и ВКонтакте несут метку share", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  test.skip(await page.evaluate(() => typeof navigator.share === "function"), "в браузере есть системное меню");
  for (const [name, medium] of [["Поделиться в Telegram", "telegram"], ["Поделиться во ВКонтакте", "vk"]]) {
    const href = await page.getByRole("link", { name }).getAttribute("href");
    const shared = new URL(new URL(href!).searchParams.get("url")!);
    expect(shared.pathname).toMatch(/^\/item\//);
    expect(shared.searchParams.get("utm_source")).toBe("share");
    expect(shared.searchParams.get("utm_medium")).toBe(medium);
  }
});

test("OG-картинка предмета отдаётся", async ({ page, request }) => {
  await page.goto(await firstItemPath(page));
  // Next 16 добавляет к адресу OG-картинки хэш — берём адрес из мета-тега.
  const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  const res = await request.get(new URL(og!).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
});

test("плитки «Разделы коллекции» ведут на лендинги категорий", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("section").filter({ hasText: "Разделы коллекции" });
  await expect(section.locator('a[href^="/catalog?category="]')).toHaveCount(0);
  const tile = section.locator('a[href^="/category/"]').first();
  await expect(tile).toBeVisible();
  const href = await tile.getAttribute("href");
  await tile.click();
  await page.waitForURL(`**${href}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

/** Все robots-мета страницы (метаданные динамических страниц стримятся в body — ищем по DOM). */
async function robotsOf(page: import("@playwright/test").Page): Promise<string[]> {
  return page.locator('meta[name="robots"]').evaluateAll((els) => els.map((e) => e.getAttribute("content") ?? ""));
}

async function canonicalOf(page: import("@playwright/test").Page): Promise<string | null> {
  const links = page.locator('link[rel="canonical"]');
  return (await links.count()) === 0 ? null : links.first().getAttribute("href");
}

test("лендинги: пустой — noindex, follow и вне sitemap; с предметами — индексируется и в sitemap", async ({ page, request }) => {
  const landings = await landingCounts();
  const empty = landings.find((l) => l.count === 0);
  const full = landings.find((l) => l.count > 0);
  if (!empty || !full) throw new Error("В локальном сиде нужен и пустой лендинг, и лендинг с предметами");
  const sitemap = await (await request.get("/sitemap.xml")).text();

  const emptyPath = `/${empty.kind}/${empty.slug}`;
  const emptyRes = await page.goto(emptyPath);
  expect(emptyRes?.status()).toBe(200);
  expect(await robotsOf(page)).toEqual(["noindex, follow"]);
  expect(sitemap).not.toContain(`${emptyPath}</loc>`);

  const fullPath = `/${full.kind}/${full.slug}`;
  const fullRes = await page.goto(fullPath);
  expect(fullRes?.status()).toBe(200);
  expect(await robotsOf(page)).toEqual([]);
  expect(await canonicalOf(page)).toMatch(new RegExp(`${fullPath}$`));
  expect(sitemap).toContain(`${fullPath}</loc>`);
  // Заголовок лендинга — через шаблон: бренд в конце и ровно один раз.
  const title = await page.title();
  expect(title).toMatch(/ — RELIQUA$/);
  expect(title.match(/RELIQUA/g)).toHaveLength(1);

  // Каждый лендинг в sitemap — с предметами; пустых там нет ни одного.
  for (const l of landings) {
    expect(sitemap.includes(`/${l.kind}/${l.slug}</loc>`), `${l.kind}/${l.slug}`).toBe(l.count > 0);
  }
});

test("sitemap: фото предметов — абсолютные адреса /media на домене сайта, без дублей и пропуска дальних ракурсов", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = xml.split("<url>").slice(1);
  const withImages = urls.filter((u) => u.includes("<image:loc>"));
  expect(withImages.length).toBeGreaterThan(0);
  let maxPhotos = 0;
  for (const u of withImages) {
    const locs = [...u.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1]);
    maxPhotos = Math.max(maxPhotos, locs.length);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs.length).toBeLessThanOrEqual(1000);
    for (const loc of locs) expect(loc).toMatch(/^https?:\/\/[^/]+\/media\/w1200\/items\//);
  }
  expect(maxPhotos).toBeGreaterThan(5);
});

test("каталог: canonical и robots по адресу", async ({ page }) => {
  const full = (await landingCounts()).find((l) => l.kind === "category" && l.count > 0);
  if (!full) throw new Error("В локальном сиде нет раздела с предметами");

  await page.goto(`/catalog?category=${full.slug}&sort=price_asc`);
  expect(await canonicalOf(page)).toMatch(new RegExp(`/category/${full.slug}$`));
  expect(await robotsOf(page)).toEqual([]);

  await page.goto("/catalog?sort=price_asc");
  expect(await canonicalOf(page)).toMatch(/\/catalog$/);

  await page.goto("/catalog?page=2");
  expect(await canonicalOf(page)).toMatch(/\/catalog\?page=2$/);
  expect(await page.title()).toBe("Каталог антиквариата — страница 2 — RELIQUA");

  await page.goto("/catalog?q=x");
  expect(await robotsOf(page)).toEqual(["noindex, follow"]);
  expect(await canonicalOf(page)).toBeNull();

  const res = await page.goto("/catalog?page=999");
  expect(res?.status()).toBe(200);
  expect(await robotsOf(page)).toEqual(["noindex, follow"]);
  await expect(page.getByRole("link", { name: "На первую страницу" })).toHaveAttribute("href", "/catalog");
});

test("подвал: ссылки на лендинги разделов с главной отвечают 200; карточка ведёт на свой раздел", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page
    .locator('footer a[href^="/category/"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect((await request.get(href)).status(), href).toBe(200);

  await page.goto(await firstItemPath(page));
  const category = page.getByRole("navigation", { name: "Хлебные крошки" }).locator('a[href^="/category/"]');
  await expect(category).toBeVisible();
  const href = await category.getAttribute("href");
  expect((await request.get(href!)).status()).toBe(200);
});

test("иконки: /favicon.ico — 200 и тип иконки; в <head> apple-touch-icon PNG, иконки SVG и PNG", async ({ page, request }) => {
  const fav = await request.get("/favicon.ico");
  expect(fav.status()).toBe(200);
  expect(fav.headers()["content-type"]).toMatch(/^image\/(x-icon|vnd\.microsoft\.icon)/);

  await page.goto("/");
  const apple = await page.locator('head link[rel="apple-touch-icon"]').getAttribute("href");
  expect(apple).toMatch(/^\/apple-icon\.png/);
  const icons = await page.locator('head link[rel="icon"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(icons.some((h) => h?.startsWith("/favicon.ico"))).toBe(true);
  expect(icons.some((h) => h?.startsWith("/icon.svg"))).toBe(true);
  expect(icons.some((h) => h?.startsWith("/icon.png"))).toBe(true);
  for (const href of [apple!, "/icon.png", "/icon-192.png"]) {
    const r = await request.get(href);
    expect(r.status(), href).toBe(200);
    expect(r.headers()["content-type"], href).toBe("image/png");
  }
});

/**
 * og:url и canonical на выборке страниц: ровно по одному на документ, og:url = canonical (абсолютный),
 * карточка для соцсетей на месте. Где лежат теги, зависит от посетителя (CLAUDE.md §8): роботам из
 * htmlLimitedBots Next отдаёт метаданные в <head>; обычному браузеру метаданные динамической страницы
 * (/catalog) стримятся — если они готовы позже, чем ушёл <head>, они остаются в скрытом <div> в <body>
 * и в <head> не переезжают. Поэтому для браузера считаем теги во всём документе, а <head> проверяем
 * под агентом робота — это то, что видит поисковик.
 */
async function expectOgUrlEqualsCanonical(page: import("@playwright/test").Page, scope: "head" | "document") {
  const paths = ["/", "/catalog", await firstItemPath(page), await firstJournalPath(page), "/category/farfor", "/about"];
  for (const path of paths) {
    await page.goto(path);
    const ogUrl = page.locator('meta[property="og:url"]');
    const canonical = page.locator('link[rel="canonical"]');
    // Дубль где угодно в документе — ошибка; для робота оба тега — в <head>.
    await expect(ogUrl, path).toHaveCount(1);
    await expect(canonical, path).toHaveCount(1);
    if (scope === "head") {
      await expect(page.locator('head meta[property="og:url"]'), path).toHaveCount(1);
      await expect(page.locator('head link[rel="canonical"]'), path).toHaveCount(1);
    }
    const href = await canonical.getAttribute("href");
    expect(href, path).toMatch(/^http/);
    expect(await ogUrl.getAttribute("content"), path).toBe(href);
    // Карточка для соцсетей на месте и у страниц со своим openGraph.
    await expect(page.locator('meta[property="og:image"]').first(), path).toHaveAttribute("content", /^http/);
  }
}

test("og:url: ровно один на странице и совпадает с canonical (браузер)", async ({ page }) => {
  await expectOgUrlEqualsCanonical(page, "document");
});

test.describe("робот поисковика", () => {
  test.use({ userAgent: "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)" });

  test("og:url: ровно один, в <head>, совпадает с canonical", async ({ page }) => {
    await expectOgUrlEqualsCanonical(page, "head");
  });
});

for (const bot of ["Googlebot/2.1", "Google-InspectionTool/1.0"]) {
  test.describe(bot, () => {
    test.use({ userAgent: `Mozilla/5.0 (compatible; ${bot})`, javaScriptEnabled: false });

    test("каталог без JavaScript отдаёт canonical и og:url в head", async ({ page }) => {
      await page.goto("/catalog?sort=newest");
      const expected = new URL("/catalog", page.url()).href;
      await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute("href", expected);
      await expect(page.locator('head meta[property="og:url"]')).toHaveAttribute("content", expected);
    });
  });
}

test("подвал показывает регистрационные данные ИП без заглушек", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer).toContainText("Политика конфиденциальности");
  await expect(footer).toContainText(/ИНН \d{12} · ОГРНИП \d{15}/);
  await expect(footer).not.toContainText("Фамилия Имя Отчество");
  await expect(footer).not.toContainText("000000000000");
});

// Regression: these widths cover narrow phones, current iPhone viewport, tablets and desktop.
test("адаптивная шапка и витрина: без выхода за экран на 320–1440 px", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  const itemPath = await firstItemPath(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [name, path] of [["home", "/"], ["catalog", "/catalog"], ["item", itemPath]] as const) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      // Review screenshots, without pixel baselines tied to one OS/font renderer.
      if (width === 390 || width === 1440) {
        const failedImages = await page.evaluate(async () => {
          await document.fonts.ready;
          const images = Array.from(document.querySelectorAll<HTMLImageElement>("main img"));
          for (const image of images) image.loading = "eager";
          await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
          return images.filter((image) => !image.complete || image.naturalWidth === 0)
            .map((image) => ({ src: image.currentSrc || image.src, alt: image.alt }));
        });
        await page.screenshot({
          path: testInfo.outputPath(`${name}-${width}.png`),
          fullPage: true,
          animations: "disabled",
        });
        if (name === "home") {
          const collections = page.locator("section").filter({
            has: page.getByRole("heading", { name: width === 390 ? "Коллекция" : "Разделы коллекции", exact: true }),
          });
          await collections.screenshot({
            path: testInfo.outputPath(`collections-${width}.png`),
            animations: "disabled",
            // The full-page screenshot above preserves the header; this isolated
            // section capture must not be obscured by the sticky page header.
            style: "body > header { visibility: hidden !important; }",
          });
        }
        if (failedImages.length > 0) {
          await writeFile(testInfo.outputPath(`${name}-${width}-image-errors.json`), JSON.stringify(failedImages, null, 2));
        }
      }
      const bounds = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
        logo: document.querySelector("header a[href='/']")!.getBoundingClientRect().toJSON(),
      }));
      expect(bounds.scroll, `${path} at ${width}px`).toBeLessThanOrEqual(bounds.viewport);
      expect(bounds.logo.left).toBeGreaterThanOrEqual(0);
      expect(bounds.logo.right).toBeLessThanOrEqual(width);
    }
    const menu = page.getByRole("button", { name: "Открыть меню" });
    if (width < 1280) {
      await expect(menu).toBeVisible();
      await menu.click();
      await expect(page.getByRole("navigation", { name: "Меню сайта" }).getByRole("link", { name: "Подбор под запрос" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(menu).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Меню сайта" })).toHaveCount(0);
    } else {
      await expect(menu).toBeHidden();
      await expect(page.getByRole("navigation", { name: "Коллекция" })).toBeVisible();
    }
  }
  await page.setViewportSize({ width: 1024, height: 844 });
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});

test("каталог: поиск и удаление активного фильтра сбрасывают страницу", async ({ page }) => {
  const term = await searchableTerm(page);
  await page.goto("/catalog?page=2");
  await page.getByRole("textbox", { name: "Запрос по каталогу" }).fill(term);
  await page.getByRole("search", { name: "Поиск по каталогу" }).getByRole("button").click();
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe(term);
  expect(new URL(page.url()).searchParams.has("page")).toBe(false);
  await expect(page.locator('main a[href^="/item/"]').first()).toBeVisible();
  await page.getByRole("link", { name: `Убрать фильтр: Поиск: ${term}` }).click();
  await expect(page).toHaveURL(/\/catalog$/);
});

test("поиск и направления коллекционера на телефоне", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/collectors");
  const directory = page.getByRole("navigation", { name: "Разделы для коллекционера" });
  await expect(directory.getByRole("listitem")).toHaveCount(4);
  const planned = directory.locator("details");
  await expect(planned.locator("summary")).toBeInViewport();
  await planned.locator("summary").click();
  await expect(directory.getByRole("listitem")).toHaveCount(12);
  await expect(planned.getByText("В разработке", { exact: true })).toHaveCount(8);
  await planned.locator("summary").click();
  await expect(directory.getByRole("link")).toHaveCount(5);
  const motifs = page.getByRole("navigation", { name: "Клейма по рисунку" });
  await expect(motifs.getByText("Якорь")).toHaveCount(0);
  await motifs.getByText("Мечи").click();
  await expect(page).toHaveURL(/motif=crossed_swords#results$/);
  await expect(page.locator("#results-title")).toBeInViewport();
  await expect(page.locator('select[name="motif"]')).toHaveValue("crossed_swords");
  await expect(page.locator('#results a[href="/marki/meissen/e2e-meissen-mark"]')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/collectors$/);
});

test("мобильные рубрики и подсказка поиска не меняют крупный экран", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/brands");
  const hint = page.getByText("Например, Мейсен", { exact: true });
  await expect(hint).toBeVisible();
  await page.locator("#brand-query").fill("Meissen");
  await expect(hint).toBeHidden();
  await page.goto("/journal");
  const topics = page.locator("main details");
  await topics.locator("summary").click();
  await topics.getByRole("link").nth(1).click();
  await expect(page).toHaveURL(/topic=/);
  await expect(topics).not.toHaveAttribute("open");
  await page.setViewportSize({ width: 640, height: 800 });
  await expect(topics).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Темы журнала" })).toBeVisible();
  await page.goto("/collectors");
  await expect(page.locator("#directions details")).toBeHidden();
  await expect(page.locator("#directions").getByRole("listitem")).toHaveCount(12);
});
