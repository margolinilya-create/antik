import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { firstItemPath, scrollPastItemCta } from "./helpers";

test("about page renders trust content", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Гарантия подлинности").first()).toBeVisible();
});

test("FAQ page has FAQPage JSON-LD", async ({ page }) => {
  await page.goto("/faq");
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
  expect(ld).toContain('"FAQPage"');
  expect(ld).toContain('"Question"');
});

test("journal lists posts and a post has Article JSON-LD", async ({ page }) => {
  await page.goto("/journal");
  const first = page.locator('a[href^="/journal/"]').first();
  await expect(first).toBeVisible();
  const href = await first.getAttribute("href");
  await first.click();
  await page.waitForURL(`**${href}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
  expect(ld).toContain('"Article"');
});

for (const [label, path, anchor, field] of [
  ["Бесплатная оценка фарфора по фото", "/sell", "valuation", "#sell-message"],
  ["Подобрать пару к предмету", "/concierge", "selection", "#src-message"],
] as const) {
  test(`из справочника к форме ${path} без отправки заявки`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/marki");
    await page.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path + "$"));
    await page.locator(`a[href="#${anchor}"]`).click();
    await expect(page.locator(`#${anchor} h2`)).toBeInViewport();
    await expect(page.locator(field)).toBeVisible();
    expect(await page.locator("html").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole("link", { name: "Сравнить клейма фарфора в справочнике" }).click();
    await expect(page).toHaveURL(/\/marki$/);
  });
}

test("sell page has a valuation form", async ({ page }) => {
  await page.goto("/sell");
  await expect(page.getByRole("button", { name: "Отправить на оценку" })).toBeVisible();
});

test("guarantees page renders and the sold archive is redirected away", async ({ page }) => {
  await page.goto("/guarantees");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Гарантии");
  await page.goto("/prodano");
  await expect(page).toHaveURL(/\/catalog$/);
});

test("item page shows the buy CTA, secondary links and trust badges", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  await expect(page.getByRole("button", { name: /^(Запросить стоимость|Приобрести)$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Предложи свою цену" })).toBeVisible();
  await expect(page.getByText("Подлинность гарантирована")).toBeVisible();
  await expect(page.getByText("Единственный экземпляр").first()).toBeVisible();
});

test("favorites: heart stays in the catalog; saved item can be removed", async ({ page }) => {
  await page.goto("/catalog");
  const href = await page.locator('main a[href^="/item/"]').first().getAttribute("href");
  expect(href).toBeTruthy();
  await page.locator('button[aria-label="В избранное"]').first().click();
  await expect(page).toHaveURL(/\/catalog$/);
  await expect(page.locator('button[aria-label="Убрать из избранного"]').first()).toHaveAttribute("aria-pressed", "true");
  await page.goto("/favorites");
  await expect(page.locator(`main a[href="${href}"]`)).toBeVisible();
  await page.getByRole("button", { name: "Убрать из избранного", exact: true }).click();
  await expect(page).toHaveURL(/\/favorites$/);
  await expect(page.locator(`main a[href="${href}"]`)).toHaveCount(0);
});

test("newsletter signup accepts an email", async ({ page }) => {
  // Dismiss the cookie banner so it doesn't overlay the footer form.
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
  await page.goto("/");
  const form = page.locator('form:has(input[name="email"])').last();
  await form.locator('input[name="email"]').fill("e2e-test@example.com");
  await form.locator('input[name="consent"]').check(); // 152-ФЗ consent required
  await form.getByRole("button", { name: /Подписаться/ }).click();
  await expect(page.getByText("Вы подписаны")).toBeVisible();
});

test("cookie banner: «Только необходимые» скрывает баннер и не грузит Метрику", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("button", { name: "Только необходимые" });
  await expect(banner).toBeVisible();
  await expect(page.getByRole("button", { name: "Принять все" })).toBeVisible();
  await banner.click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: "Только необходимые" })).toHaveCount(0);
  await expect(page.locator("script#yandex-metrica")).toHaveCount(0);
});

test("«Настройки cookie» в подвале: отзыв согласия — «Только необходимые»", async ({ page, context, baseURL }) => {
  // Посетитель раньше нажал «Принять все», у него есть кука first-touch атрибуции.
  // Скрипт срабатывает и на перезагрузке, поэтому пишет выбор, только пока его нет.
  await page.addInitScript(() => {
    try {
      if (!localStorage.getItem("antik-cookie-consent")) localStorage.setItem("antik-cookie-consent", "all");
    } catch {
      /* ignore */
    }
  });
  const ft = { landing: "/", ts: "2026-12-06T00:00:00.000Z", utm_source: "e2e" };
  await context.addCookies([
    { name: "reliqua_ft", value: encodeURIComponent(JSON.stringify(ft)), url: baseURL!, sameSite: "Lax" },
  ]);
  const hasFt = async () => (await context.cookies()).some((c) => c.name === "reliqua_ft");
  const settings = page.getByRole("contentinfo").getByRole("button", { name: "Настройки cookie" });
  const banner = page.getByRole("region", { name: "Настройки cookie" });

  await page.goto("/");
  expect(await hasFt()).toBe(true);
  await settings.click();
  await expect(banner).toBeVisible();
  await expect(banner).toBeFocused();
  await expect(banner).toContainText("Сейчас разрешены все cookie, включая аналитические");
  const axe = await new AxeBuilder({ page })
    .include('[role="region"][aria-label="Настройки cookie"]')
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);

  await banner.getByRole("button", { name: "Только необходимые" }).click();
  await expect(banner).toBeHidden();
  await expect(settings).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem("antik-cookie-consent"))).toBe("necessary");
  expect(await hasFt()).toBe(false);

  // Следующая загрузка помнит отзыв, кука атрибуции не возвращается. Аналитика вне
  // боевого хоста выключена при любом выборе, поэтому то, что после отзыва она не
  // грузится, проверяет tests/unit/consent-withdraw.test.ts.
  await page.reload();
  await settings.click();
  await expect(banner).toContainText("Сейчас разрешены только необходимые cookie");
  expect(await hasFt()).toBe(false);
});

test.describe("липкая панель на телефоне", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("появляется, когда «Приобрести» ушла за экран, и ведёт в корзину", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "all"));
    await page.goto(await firstItemPath(page));
    test.skip((await page.locator("#item-cta").getByRole("button", { name: /^(Запросить стоимость|Приобрести)$/ }).count()) === 0, "первый предмет не в наличии");
    const bar = page.locator("[data-sticky-cta]");
    await expect(bar).toBeHidden();
    await scrollPastItemCta(page);
    await expect(bar).toBeVisible();
    await bar.getByRole("button", { name: /^(Запросить стоимость|Приобрести)$/ }).click();
    await page.waitForURL("**/cart");
  });

  test("не перекрывает cookie-баннер: появляется после выбора", async ({ page }) => {
    await page.goto(await firstItemPath(page));
    test.skip((await page.locator("[data-sticky-cta]").count()) === 0, "первый предмет продан");
    await scrollPastItemCta(page);
    const bar = page.locator("[data-sticky-cta]");
    await expect(page.getByRole("button", { name: "Только необходимые" })).toBeVisible();
    await expect(bar).toBeHidden();
    await page.getByRole("button", { name: "Только необходимые" }).click();
    await expect(bar).toBeVisible();
  });
});
