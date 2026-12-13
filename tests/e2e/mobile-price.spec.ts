import { test, expect } from "@playwright/test";
import { anonClient } from "./helpers";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("на телефоне запрос цены открывает форму с выбранным предметом", async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  const { data, error } = await anonClient().from("items").select("slug")
    .eq("status", "in_stock").eq("price_on_request", true).limit(1).single();
  if (error || !data) throw new Error("В тестовой базе нужен доступный предмет с ценой по запросу");
  const path = `/item/${data.slug}`;
  await page.goto(path);
  await page.locator("#item-cta").getByRole("button", { name: "Запросить стоимость" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.locator(`a[href="${path}"]`).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Выбранные предметы" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Запросить стоимость" })).toBeVisible();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const bounds = await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>("main img")).map((image) => image.decode().catch(() => undefined)));
      return { scroll: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth };
    });
    expect(bounds.scroll, `cart at ${width}px`).toBeLessThanOrEqual(bounds.viewport);
    await page.screenshot({ path: testInfo.outputPath(`cart-${width}.png`), fullPage: true, animations: "disabled" });
  }
});

// Full purchase flow against the local fixture DB only (no real client leads).
test("мобильная заявка на цену: отправка и подтверждение", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  const { data, error } = await anonClient().from("items").select("slug")
    .eq("status", "in_stock").eq("price_on_request", true).limit(1).single();
  if (error || !data) throw new Error("В тестовой базе нужен доступный предмет с ценой по запросу");
  await page.goto(`/item/${data.slug}`);
  await page.locator("#item-cta").getByRole("button", { name: "Запросить стоимость" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.locator("#cart-name").fill("E2E Мобильная заявка");
  await page.locator("#cart-email").fill("e2e-mobile@example.com");
  await page.locator("#cart-consent").check();
  await page.getByRole("button", { name: "Запросить стоимость" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Заявка отправлена" })).toBeVisible();
});

test("мобильное меню закрывается по выбранным предметам и избранному, включая текущую страницу", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  for (const [name, path] of [["Выбранные предметы", "/cart"], ["Избранное", "/favorites"]] as const) {
    await page.goto("/");
    // Repeat on the destination too: a pathname-only effect would miss this case.
    for (const step of ["переход", "текущая страница"]) {
      await page.setViewportSize(step === "переход" ? { width: 320, height: 568 } : { width: 390, height: 844 });
      const previousOverflow = await page.evaluate(() => document.body.style.overflow);
      await page.getByRole("button", { name: "Открыть меню" }).click();
      const menu = page.getByRole("navigation", { name: "Меню сайта" });
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("link")).toHaveText([
        "Каталог", "Подбор под запрос", "Предложить антиквариат", "Справочник клейм", "Бренды", "Журнал", "О нас",
      ]);
      await expect(menu.locator('a[href*="category="]')).toHaveCount(0);
      const bounds = await page.locator("#mobile-menu").evaluate((panel) => ({
        scroll: panel.scrollHeight,
        visible: panel.clientHeight,
        bottom: panel.getBoundingClientRect().bottom,
        viewport: window.innerHeight,
      }));
      expect(bounds.scroll, `${name}: пункты меню помещаются (${step})`).toBeLessThanOrEqual(bounds.visible + 1);
      expect(bounds.bottom).toBeLessThanOrEqual(bounds.viewport);
      await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
      await page.locator("header").getByRole("link", { name, exact: true }).click();
      await expect.poll(() => new URL(page.url()).pathname).toBe(path);
      await expect(page.getByRole("navigation", { name: "Меню сайта" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Открыть меню" })).toBeVisible();
      await expect.poll(
        () => page.evaluate(() => document.body.style.overflow),
        { message: `${name}: прокрутка восстановлена (${step})` },
      ).toBe(previousOverflow);
    }
  }
});

test("поиск из открытого мобильного меню сохраняет фокус и затем разблокирует страницу", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.goto("/");
  const previousOverflow = await page.evaluate(() => document.body.style.overflow);
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await expect(page.getByRole("navigation", { name: "Меню сайта" })).toBeVisible();
  const trigger = page.getByRole("button", { name: "Поиск по сайту", exact: true });
  await trigger.click();
  await expect(page.getByRole("navigation", { name: "Меню сайта" })).toHaveCount(0);
  const dialog = page.getByRole("dialog", { name: "Поиск по сайту", exact: true });
  const query = dialog.getByLabel("Поисковый запрос");
  const close = dialog.getByRole("button", { name: "Закрыть поиск" });
  await expect(query).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(query).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(previousOverflow);
});

test("мобильные фильтры: группы раскрываются отдельно, выбор и показ предметов закрывают панель", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.goto("/catalog");
  const toggle = page.getByRole("button", { name: /^Фильтры/ });
  await toggle.click();
  await expect(page.getByRole("button", { name: "Категория", exact: true })).toHaveAttribute("aria-expanded", "true");
  const material = page.getByRole("button", { name: "Материал", exact: true });
  await expect(material).toHaveAttribute("aria-expanded", "false");
  await material.click();
  await expect(material).toHaveAttribute("aria-expanded", "true");
  const option = page.locator("#catalog-facet-material").getByRole("link").first();
  const href = await option.getAttribute("href");
  expect(href).toBeTruthy();
  await option.click();
  await expect(page).toHaveURL(new URL(href!, page.url()).href);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();

  await toggle.click();
  await expect(material).toHaveAttribute("aria-expanded", "true");
  const filteredUrl = page.url();
  await page.getByRole("button", { name: /^Показать предметы/ }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("region", { name: "Результаты каталога" })).toBeFocused();
  await expect(page).toHaveURL(filteredUrl);
});
