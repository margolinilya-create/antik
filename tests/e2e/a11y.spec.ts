import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { firstItemPath, firstJournalPath, scrollPastItemCta } from "./helpers";

// Automated WCAG 2 A/AA scan of key pages. Fails on serious/critical issues.
// Item and journal pages are resolved from live lists — slugs are live data.
// Юридические страницы: ссылки в тексте подчёркнуты (axe link-in-text-block, A-04).
const PAGES = ["/", "/catalog", "item", "journal", "/sell", "/faq", "/oferta", "/politika-konfidencialnosti"];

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
for (const path of ["/", "/catalog", "/category/farfor", "/search?q=фарфор"]) {
  test(`a11y: порядок заголовков ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withRules(["heading-order"]).analyze();
    expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual([]);
  });
}

// A-01: на 320 px ничего не уходит за правый край (body с overflow-x: hidden иначе просто обрезал бы).
for (const path of ["/", "/catalog", "item"]) {
  test(`320 px: нет горизонтального выхода за край ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await open(page, path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const out = [...document.querySelectorAll("body *")]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.right > width + 0.5;
        })
        .slice(0, 5)
        .map((el) => `${el.tagName}.${String(el.getAttribute("class") ?? "").slice(0, 40)}`);
      return { scrollWidth: document.documentElement.scrollWidth, width, out };
    });
    expect(overflow.out).toEqual([]);
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.width);
  });
}

// A-05: значки шапки и кнопка меню — поле касания не меньше 24 × 24.
test("шапка: значки и кнопка меню — не меньше 24 × 24 px (телефон)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  for (const name of ["Открыть меню", "Поиск по сайту", "Избранное", "Корзина"]) {
    const box = await page.locator("header").getByRole(name === "Открыть меню" || name === "Поиск по сайту" ? "button" : "link", { name }).first().boundingBox();
    expect(box, name).not.toBeNull();
    expect(box!.width, name).toBeGreaterThanOrEqual(24);
    expect(box!.height, name).toBeGreaterThanOrEqual(24);
  }
});
