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
  await page.locator("#item-cta").getByRole("button", { name: "Узнать цену" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.locator(`a[href="${path}"]`).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Отправить заявку" })).toBeVisible();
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
  await page.locator("#item-cta").getByRole("button", { name: "Узнать цену" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.locator("#cart-name").fill("E2E Мобильная заявка");
  await page.locator("#cart-email").fill("e2e-mobile@example.com");
  await page.locator("#cart-consent").check();
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Заявка отправлена" })).toBeVisible();
});

test("мобильное меню закрывается по корзине и избранному, включая текущую страницу", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  for (const [name, path] of [["Корзина", "/cart"], ["Избранное", "/favorites"]] as const) {
    await page.goto("/");
    // Repeat on the destination too: a pathname-only effect would miss this case.
    for (const step of ["переход", "текущая страница"]) {
      const previousOverflow = await page.evaluate(() => document.body.style.overflow);
      await page.getByRole("button", { name: "Открыть меню" }).click();
      await expect(page.getByRole("navigation", { name: "Меню сайта" })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
      await page.getByRole("dialog", { name: "Навигация по сайту" }).getByRole("link", { name, exact: true }).click();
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

test("мобильное меню целиком помещается на экран без категорий и прокрутки", async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.goto("/");
  for (const [width, height] of [[320, 568], [320, 480], [390, 667], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const opener = page.getByRole("button", { name: "Открыть меню" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Навигация по сайту" });
    const nav = dialog.getByRole("navigation", { name: "Меню сайта" });
    await expect(nav.getByRole("link")).toHaveText([
      "Каталог", "Подбор под запрос", "Предложить антиквариат", "Справочник клейм", "Бренды", "Журнал", "О нас",
    ]);
    await expect(nav.locator('a[href*="category="]')).toHaveCount(0);
    const bounds = await dialog.evaluate(async (element) => {
      await document.fonts.ready;
      const nav = element.querySelector("nav")!;
      return {
        dialogScroll: element.scrollHeight,
        dialogHeight: element.clientHeight,
        navScroll: nav.scrollHeight,
        navHeight: nav.clientHeight,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        controls: Array.from(element.querySelectorAll("a, button")).map((link) => {
          const rect = link.getBoundingClientRect();
          return { name: link.textContent || link.getAttribute("aria-label"), top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
        }),
      };
    });
    expect(bounds.dialogScroll, `dialog ${width}×${height}`).toBeLessThanOrEqual(bounds.dialogHeight);
    expect(bounds.navScroll, `navigation ${width}×${height}`).toBeLessThanOrEqual(bounds.navHeight);
    for (const control of bounds.controls) {
      expect(control.top, `${control.name}: top`).toBeGreaterThanOrEqual(0);
      expect(control.left, `${control.name}: left`).toBeGreaterThanOrEqual(0);
      expect(control.bottom, `${control.name}: bottom at ${width}×${height}`).toBeLessThanOrEqual(bounds.viewport.height);
      expect(control.right, `${control.name}: right at ${width}×${height}`).toBeLessThanOrEqual(bounds.viewport.width);
    }
    await expect(dialog.getByRole("button", { name: "Закрыть меню" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(nav.getByRole("link", { name: "О нас", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Закрыть меню" })).toBeFocused();
    if ((width === 320 && height === 568) || width === 844) {
      await page.screenshot({ path: testInfo.outputPath(`menu-${width}x${height}.png`), animations: "disabled" });
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
  }
});

test("поиск из мобильного меню получает фокус и освобождает прокрутку после закрытия", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("antik-cookie-consent", "necessary"));
  await page.goto("/");
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await page.getByRole("dialog", { name: "Навигация по сайту" }).getByRole("button", { name: "Поиск по сайту" }).click();
  await expect(page.getByRole("dialog", { name: "Навигация по сайту" })).toHaveCount(0);
  const search = page.getByRole("dialog", { name: "Поиск по сайту" });
  await expect(search).toBeVisible();
  await expect(search.getByRole("searchbox", { name: "Поисковый запрос" })).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await search.getByRole("button", { name: "Закрыть поиск" }).click();
  await expect(search).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
});

