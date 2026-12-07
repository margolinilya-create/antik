import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { firstItemPath, firstJournalPath, scrollPastItemCta } from "./helpers";

// Automated WCAG 2 A/AA scan of key pages. Fails on serious/critical issues.
// Item and journal pages are resolved from live lists — slugs are live data.
const PAGES = ["/", "/catalog", "item", "journal", "/sell", "/faq"];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
});

async function scan(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(
    serious,
    JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), null, 2),
  ).toEqual([]);
}

async function open(page: Page, path: string) {
  if (path === "item") return page.goto(await firstItemPath(page));
  if (path === "journal") return page.goto(await firstJournalPath(page));
  return page.goto(path);
}

for (const path of PAGES) {
  test(`a11y: ${path}`, async ({ page }) => {
    await open(page, path);
    await page.waitForLoadState("networkidle");
    await scan(page);
  });
}

test("a11y: лайтбокс фото", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.locator('[data-slide="0"]').click();
  await expect(page.locator("dialog[data-lightbox]")).toBeVisible();
  await scan(page, "dialog[data-lightbox]");
  await page.getByRole("button", { name: "Увеличить фото" }).click();
  await scan(page, "dialog[data-lightbox]");
});

test("a11y: открытые формы карточки", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await page.getByRole("button", { name: "Предложи свою цену" }).click();
  await page.getByRole("button", { name: "Запросить фото / видео" }).click();
  await expect(page.locator("form")).not.toHaveCount(0);
  await scan(page, "main");
});

test("a11y: лента фото на телефоне (карусель)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(await firstItemPath(page));
  await scan(page, '[aria-roledescription="карусель"]');
});

test("a11y: липкая панель на телефоне", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(await firstItemPath(page));
  test.skip((await page.locator("[data-sticky-cta]").count()) === 0, "первый предмет продан");
  await scrollPastItemCta(page);
  await expect(page.locator("[data-sticky-cta]")).toBeVisible();
  await scan(page, "[data-sticky-cta]");
});

// Порядок заголовков (axe heading-order — best practice, не WCAG-тег, поэтому отдельно):
// h1 → h2 → h3 без пропусков на главной (полоса гарантий), в каталоге (фасеты, карточки) и на лендинге.
for (const path of ["/", "/catalog", "/category/farfor"]) {
  test(`a11y: порядок заголовков ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withRules(["heading-order"]).analyze();
    expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual([]);
  });
}
