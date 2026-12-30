import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Справочник марок (/marki): каркас без данных — коды ответа, canonical, noindex выдачи,
// настоящие 404 и доступность. Проверки с реальными марками — в плане наполнения (план 3).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
});

/** Метаданные динамических страниц стримятся в body — читаем по DOM. */
async function robotsOf(page: Page): Promise<string[]> {
  return page.locator('meta[name="robots"]').evaluateAll((els) => els.map((e) => e.getAttribute("content") ?? ""));
}

async function canonicalOf(page: Page): Promise<string | null> {
  const links = page.locator('link[rel="canonical"]');
  return (await links.count()) === 0 ? null : links.first().getAttribute("href");
}

test("/marki — 200, H1, canonical на себя, индексируется", async ({ page }) => {
  const res = await page.goto("/marki");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Клейма фарфора");
  expect(new URL((await canonicalOf(page)) ?? "", "http://x").pathname).toBe("/marki");
  expect((await robotsOf(page)).some((c) => c.includes("noindex"))).toBe(false);
  await expect(page.getByRole("search", { name: "Определитель марок" })).toBeVisible();
});

test("выдача определителя — noindex, follow и без canonical", async ({ page }) => {
  const res = await page.goto("/marki?color=blue");
  expect(res?.status()).toBe(200);
  const robots = await robotsOf(page);
  expect(robots.some((c) => c.includes("noindex") && c.includes("follow"))).toBe(true);
  expect(await canonicalOf(page)).toBeNull();
});

test("/marki/priznaki — 200 и canonical на себя", async ({ page }) => {
  const res = await page.goto("/marki/priznaki");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Датирующие надписи");
  expect(new URL((await canonicalOf(page)) ?? "", "http://x").pathname).toBe("/marki/priznaki");
});

for (const path of [
  "/marki/strana/net-takoy-strany-e2e",
  "/marki/net-takoy-fabriki-e2e",
  "/marki/net-takoy-fabriki-e2e/net-takoy-marki-e2e",
  "/marki/priznaki/net-takoy-nadpisi-e2e",
]) {
  test(`несуществующий ${path} → 404 и ровно один noindex`, async ({ request }) => {
    const raw = await request.get(path);
    expect(raw.status()).toBe(404);
    const tags = (await raw.text()).match(/<meta\s+name="robots"[^>]*>/g) ?? [];
    expect(tags).toHaveLength(1);
    expect(tags[0]).toContain("noindex");
  });
}

test("sitemap.xml содержит хаб справочника", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/marki</loc>");
  expect(xml).toContain("/marki/priznaki</loc>");
});

test("подвал ведёт в справочник марок", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Клейма", exact: true }).click();
  await expect(page).toHaveURL(/\/marki$/);
});

for (const path of ["/marki", "/marki/priznaki"]) {
  test(`a11y: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(
      serious,
      JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), null, 2),
    ).toEqual([]);
  });
}

for (const [factory, history] of [["meissen", "/maker/meissen"], ["kpm", "/marki/kpm"]]) {
  test(`история со страницы клейма ${factory}`, async ({ page }) => {
    await page.goto(`/marki/${factory}/e2e-${factory}-mark`);
    const link = page.getByRole("link", { name: "История мануфактуры", exact: true });
    await expect(link).toHaveAttribute("href", history + "#brand-history");
    await link.click();
    await expect(page.locator("#brand-history-title")).toBeInViewport();
  });
}

test("выдача всех клейм сохраняет режим при возврате на первую страницу", async ({ page }) => {
  await page.goto("/marki");
  await page.getByRole("button", { name: "Показать клейма" }).click();
  await expect(page.locator(".k-result-list")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("all")).toBe("1");
  await page.goto("/marki?page=100");
  const first = page.getByRole("link", { name: "К первой странице" });
  await expect(first).toHaveAttribute("href", "/marki?all=1#results");
  await first.click();
  await expect(page.locator(".k-result-list")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
