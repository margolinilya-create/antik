import { test, expect } from "@playwright/test";
import { firstItemPath } from "./helpers";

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
  await expect(page.getByRole("button", { name: "Приобрести" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Предложи свою цену" })).toBeVisible();
  await expect(page.getByText("Подлинность гарантирована")).toBeVisible();
  await expect(page.getByText("Единственный экземпляр").first()).toBeVisible();
});

test("favorites: add from item card heart, see on /favorites", async ({ page }) => {
  await page.goto("/catalog");
  await page.locator('button[aria-label="В избранное"]').first().click();
  await page.goto("/favorites");
  await expect(page.locator('a[href^="/item/"]').first()).toBeVisible();
});

test("newsletter signup accepts an email", async ({ page }) => {
  // Dismiss the cookie banner so it doesn't overlay the footer form.
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "1");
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

test("«Настройки cookie» в подвале: отзыв согласия — «Только необходимые»", async ({ browser, baseURL }) => {
  // Посетитель раньше нажал «Принять все», у него есть кука first-touch атрибуции.
  const context = await browser.newContext({
    baseURL,
    storageState: {
      cookies: [],
      origins: [{ origin: baseURL!, localStorage: [{ name: "antik-cookie-consent", value: "all" }] }],
    },
  });
  const ft = { landing: "/", ts: "2026-12-06T00:00:00.000Z", utm_source: "e2e" };
  await context.addCookies([
    { name: "reliqua_ft", value: encodeURIComponent(JSON.stringify(ft)), url: baseURL!, sameSite: "Lax" },
  ]);
  const cookieNames = async () => (await context.cookies()).map((c) => c.name);
  const page = await context.newPage();
  const analytics: string[] = [];
  page.on("request", (r) => {
    if (/mc\.yandex\.ru|googletagmanager\.com|google-analytics\.com/.test(r.url())) analytics.push(r.url());
  });

  await page.goto("/");
  await expect(page.getByRole("button", { name: "Принять все" })).toHaveCount(0); // выбор уже сделан
  expect(await cookieNames()).toContain("reliqua_ft");

  const settings = page.getByRole("contentinfo").getByRole("button", { name: "Настройки cookie" });
  await settings.click();
  const banner = page.getByRole("region", { name: "Настройки cookie" });
  await expect(banner).toBeVisible();
  await expect(banner).toBeFocused();
  await expect(banner).toContainText("Сейчас разрешены все cookie, включая аналитические");

  await banner.getByRole("button", { name: "Только необходимые" }).click();
  await expect(banner).toBeHidden();
  await expect(settings).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem("antik-cookie-consent"))).toBe("necessary");
  expect(await cookieNames()).not.toContain("reliqua_ft");

  // Следующая загрузка: баннера нет, счётчиков и куки атрибуции тоже.
  await page.reload();
  await expect(page.getByRole("button", { name: "Только необходимые" })).toHaveCount(0);
  await expect(page.locator("script#yandex-metrica")).toHaveCount(0);
  expect(await cookieNames()).not.toContain("reliqua_ft");
  expect(analytics).toEqual([]);
  await context.close();
});
