import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { loginAsOwner } from "./helpers";

// Словарь (/slovar, план 4): коды ответа, canonical, noindex выдачи поиска, 404, sitemap, подвал,
// доступность и полный путь термина в админке: черновик (404) → публикация (200, DefinedTerm) → снова 404.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
});

async function robotsOf(page: Page): Promise<string[]> {
  return page.locator('meta[name="robots"]').evaluateAll((els) => els.map((e) => e.getAttribute("content") ?? ""));
}

async function canonicalOf(page: Page): Promise<string | null> {
  const links = page.locator('link[rel="canonical"]');
  return (await links.count()) === 0 ? null : links.first().getAttribute("href");
}

test("/slovar — 200, H1, canonical на себя, индексируется", async ({ page }) => {
  const res = await page.goto("/slovar");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Словарь коллекционера");
  expect(new URL((await canonicalOf(page)) ?? "", "http://x").pathname).toBe("/slovar");
  expect((await robotsOf(page)).some((c) => c.includes("noindex"))).toBe(false);
  await expect(page.getByRole("search", { name: "Поиск по словарю" })).toBeVisible();
});

test("выдача поиска по словарю — noindex, follow и без canonical", async ({ page }) => {
  const res = await page.goto("/slovar?q=" + encodeURIComponent("бисквит, (тест)"));
  expect(res?.status()).toBe(200);
  expect((await robotsOf(page)).some((c) => c.includes("noindex") && c.includes("follow"))).toBe(true);
  expect(await canonicalOf(page)).toBeNull();
});

test("несуществующий термин → 404 и ровно один noindex", async ({ request }) => {
  const raw = await request.get("/slovar/net-takogo-termina-e2e");
  expect(raw.status()).toBe(404);
  const tags = (await raw.text()).match(/<meta\s+name="robots"[^>]*>/g) ?? [];
  expect(tags).toHaveLength(1);
  expect(tags[0]).toContain("noindex");
});

test("sitemap.xml содержит словарь", async ({ request }) => {
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/slovar</loc>");
});

test("подвал ведёт в словарь", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Словарь", exact: true }).click();
  await expect(page).toHaveURL(/\/slovar$/);
});

test("a11y: /slovar", async ({ page }) => {
  await page.goto("/slovar");
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(serious, JSON.stringify(serious.map((v) => ({ id: v.id, nodes: v.nodes.length })), null, 2)).toEqual([]);
});

test("термин в админке: черновик → публикация → черновик", async ({ page, request }) => {
  const ts = Date.now();
  const term = `e2e термин ${ts}`;
  const slug = `e2e-termin-${ts}`;
  const sourceTitle = `e2e источник словаря ${ts}`;
  page.on("dialog", (d) => d.accept());
  await loginAsOwner(page);

  await page.goto("/admin/sources");
  const newSource = page.locator("section", { has: page.getByRole("heading", { name: "Новый источник" }) });
  await newSource.getByLabel("Название").fill(sourceTitle);
  await newSource.getByLabel("Ссылка").fill("https://example.org/glossary");
  await newSource.getByRole("button", { name: "Добавить источник" }).click();
  await expect(newSource.getByRole("status")).toHaveText("Сохранено");

  await page.goto("/admin/glossary/new");
  await page.getByLabel("Термин", { exact: true }).fill(term);
  await page.getByLabel("Адрес (slug)").fill(slug);
  await page.getByLabel("Краткое определение").fill("Определение термина для проверки.");
  await page.getByLabel("Текст", { exact: true }).fill("Текст термина для проверки словаря. ".repeat(10));
  await page.getByRole("button", { name: "Создать" }).click();
  await page.waitForURL(/\/admin\/glossary\/[0-9a-f-]{36}\/edit$/);
  const editUrl = page.url();

  const path = `/slovar/${slug}`;
  expect((await request.get(path)).status()).toBe(404);

  const sources = page.locator("section", { has: page.getByRole("heading", { name: "Источники" }) });
  await sources.locator('select[name="source_id"]').selectOption({ label: sourceTitle });
  await sources.getByRole("button", { name: "+ Добавить источник" }).click();
  await expect(sources.locator("li", { hasText: sourceTitle })).toBeVisible();
  await page.getByRole("button", { name: "Проверено и опубликовать" }).click();
  await expect(page.getByText("Статус: Опубликовано")).toBeVisible();

  await expect.poll(async () => (await request.get(path)).status(), { timeout: 15_000 }).toBe(200);
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(term);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"DefinedTerm"'))).toBe(true);
  expect(new URL((await canonicalOf(page)) ?? "", "http://x").pathname).toBe(path);

  await page.goto("/slovar");
  await expect(page.getByRole("link", { name: term })).toBeVisible();
  // Как при выборе буквы, обычный якорь создаёт отдельную запись истории.
  // Проверяем содержимое после возврата, поскольку URL мог измениться сам.
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => { location.hash = "main-content"; });
  await page.getByRole("link", { name: term }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(term);
  const back = page.locator(".k-back");
  await expect(back).toHaveAttribute("href", "/slovar#main-content");
  await back.click();
  await expect(page).toHaveURL(/\/slovar#main-content$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Словарь коллекционера");
  await expect(page.getByRole("link", { name: term })).toBeVisible();

  await page.goto(editUrl);
  await page.getByRole("button", { name: "В черновик" }).click();
  await expect(page.getByText("Статус: Черновик")).toBeVisible();
  await expect.poll(async () => (await request.get(path)).status(), { timeout: 15_000 }).toBe(404);

  // Уборка: термин, затем источник.
  await page.getByRole("button", { name: "Удалить термин" }).click();
  await page.waitForURL(/\/admin\/glossary$/);
  await page.goto(`/admin/sources?q=${encodeURIComponent(sourceTitle)}`);
  const row = page.locator(`[data-source-row="${sourceTitle}"]`);
  await row.locator("summary").click();
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0);
});

test("a11y: экраны словаря в админке", async ({ page }) => {
  await loginAsOwner(page);
  for (const path of ["/admin/glossary", "/admin/glossary/new"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(serious, `${path}: ${JSON.stringify(serious.map((v) => ({ id: v.id, nodes: v.nodes.length })))}`).toEqual([]);
  }
});
