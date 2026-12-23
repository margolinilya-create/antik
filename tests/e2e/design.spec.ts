import { test, expect, type Page } from "@playwright/test";
import { firstItemPath, scrollPastItemCta } from "./helpers";

// Правки по дизайн-ревью фазы 3: вёрстка витрины на телефоне и цели касания.
const PHONE = { width: 390, height: 844 };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("antik-cookie-consent", "necessary");
    } catch {
      /* ignore */
    }
  });
});

/** Правый край элемента относительно правого края контейнера (≤ 0 — внутри). */
async function overhang(page: Page, inner: string, outer: string): Promise<number> {
  return page.evaluate(
    ([i, o]) => {
      const a = document.querySelector(i)!.getBoundingClientRect();
      const b = document.querySelector(o)!.getBoundingClientRect();
      return Math.round(a.right - b.right);
    },
    [inner, outer] as const,
  );
}

test("главная на телефоне: блок подписки не вылезает за край экрана", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const section = page.locator("section").filter({ has: page.locator('input[name="source"][value="home"]') });
  await expect(section).toBeVisible();
  await section.evaluate((el) => el.setAttribute("data-test-newsletter", ""));
  expect(await overhang(page, "[data-test-newsletter] button[type=submit]", "[data-test-newsletter]")).toBeLessThanOrEqual(0);
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1]);
});

test("главная: заголовок блока подписки не повторяется надписью над полем", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main").getByText("Новые поступления — первыми", { exact: true })).toHaveCount(1);
});

test("полоса преимуществ на телефоне: все пункты видны целиком, без прокрутки вбок", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/catalog");
  const bar = page.getByRole("complementary", { name: "Преимущества галереи" });
  const items = bar.getByRole("listitem");
  await expect(items).toHaveCount(3);
  for (const box of await items.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(PHONE.width);
  }
});

test("на телефоне стрелки ссылок главной остаются рядом с текстом", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const links = page.locator("main .gallery-text-link").filter({ has: page.locator("svg") });
  await expect(links.filter({ hasText: "Все предметы" })).toHaveCount(1);
  await expect(links.filter({ hasText: "Открыть справочник" })).toHaveCount(1);
  for (const link of await links.all()) {
    const { label, lines, aligned } = await link.evaluate((el) => {
      const arrow = el.querySelector("svg")!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el.firstChild!);
      const text = range.getBoundingClientRect();
      const mid = arrow.top + arrow.height / 2;
      return {
        label: el.textContent, lines: range.getClientRects().length,
        aligned: mid >= text.top && mid <= text.bottom && arrow.left >= text.right,
      };
    });
    expect(lines, label ?? "").toBe(1);
    expect(aligned, label ?? "").toBe(true);
  }
});

test("разделы коллекции на телефоне заполняют последнюю строку двумя равными плитками", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const grid = page.locator("#collection-sections .collection-grid");
  const tiles = grid.locator('a[href^="/category/"]');
  const catalog = grid.getByRole("link", { name: /Весь каталог/ });
  await expect(tiles.first()).toBeVisible();
  const odd = (await tiles.count()) % 2 === 1;
  await expect(catalog).toHaveCount(odd ? 1 : 0);
  const cells = await grid.locator("a:visible").evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().toJSON()),
  );
  expect(cells.length).toBeGreaterThanOrEqual(2);
  expect(cells.length % 2).toBe(0);
  const [left, right] = cells.slice(-2);
  const width = await grid.evaluate((el) => el.clientWidth);
  expect(Math.abs(left.top - right.top)).toBeLessThanOrEqual(1);
  expect(Math.abs(left.width - right.width)).toBeLessThanOrEqual(1);
  expect(right.left).toBeGreaterThanOrEqual(left.right);
  expect(Math.abs(right.right - left.left - width)).toBeLessThanOrEqual(1);
  if (odd) {
    await expect(catalog).toHaveAttribute("href", "/catalog");
    await catalog.click();
    await expect(page).toHaveURL(/\/catalog$/);
  }
});

test("карточка на телефоне: тихие ссылки ловят касание и чуть выше/ниже текста (≥ 24 px)", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(await firstItemPath(page));
  const targets = [
    page.getByRole("button", { name: "Предложи свою цену" }),
    page.getByRole("button", { name: "Запросить фото / видео" }),
    page.getByRole("button", { name: "Скопировать ссылку" }),
  ];
  const telegram = page.getByRole("link", { name: "Поделиться в Telegram" });
  if (await telegram.count()) targets.push(telegram);
  for (const target of targets) {
    await target.scrollIntoViewIfNeeded();
    const hits = await target.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      // Поле касания не меньше 24 px: центр ± 12 px попадает в сам элемент.
      const cy = r.top + r.height / 2;
      return [cy - 12, cy + 12].map((y) => {
        const hit = document.elementFromPoint(x, y);
        return !!hit && (hit === el || el.contains(hit));
      });
    });
    expect(hits, await target.innerText()).toEqual([true, true]);
  }
});

test("карточка: «Похожие предметы» набраны тем же шрифтом, что «Описание» и «Состояние»", async ({ page }) => {
  await page.goto(await firstItemPath(page));
  const related = page.getByRole("heading", { level: 2, name: "Похожие предметы" });
  test.skip((await related.count()) === 0, "у предмета нет похожих");
  const font = (name: string) =>
    page.getByRole("heading", { level: 2, name, exact: true }).evaluate((el) => getComputedStyle(el).fontFamily);
  expect(await font("Похожие предметы")).toBe(await font("Описание"));
});

test("главная: предлог «с» в герое не висит в конце строки", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const h1 = await page.getByRole("heading", { level: 1 }).textContent();
    expect(h1).toContain("с историей");
  }
});

test("шапка: у навигаций разные подписи — читалка экрана их различает", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Коллекция" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Галерея" })).toBeVisible();
});

test("контакты галереи доступны в шапке, меню, разделе о галерее и подвале", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (value: string) => { document.body.dataset.copied = value; } },
    });
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/about");
  const header = page.getByRole("banner");
  const main = page.getByRole("main");
  const footer = page.getByRole("contentinfo");
  const menu = page.locator("#mobile-menu");
  const contacts = [
    { href: "tel:+79516804502", text: "+7 (951) 680-45-02", copy: "Скопировать номер телефона" },
    { href: "mailto:reliqua.art@gmail.com", text: "reliqua.art@gmail.com", copy: "Скопировать адрес электронной почты" },
  ];
  for (const { href, text } of contacts) {
    const icon = header.locator(`a[href="${href}"]`);
    await expect(icon.locator("svg")).toBeVisible();
    await expect(icon).toHaveAttribute("title", text);
    await expect(icon).toHaveCSS("width", "44px");
    await expect(icon).toHaveCSS("height", "44px");
  }
  await page.setViewportSize({ width: 320, height: 568 });
  for (const section of [main, footer, menu]) {
    if (section === menu) await page.getByRole("button", { name: "Открыть меню" }).click();
    for (const { href, text, copy } of contacts) {
      const link = section.locator(`a[href="${href}"]`);
      await expect(link).toBeVisible();
      await expect(link).toContainText(text);
      await section.getByRole("button", { name: copy }).click();
      await expect(page.locator("body")).toHaveAttribute("data-copied", href.split(":")[1]);
    }
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Открыть меню" })).toBeFocused();
});

test("карточка на телефоне: элемент в фокусе не прячется под липкой панелью", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(await firstItemPath(page));
  const panel = page.locator("[data-sticky-cta]");
  test.skip((await panel.count()) === 0, "у предмета нет липкой панели");
  await scrollPastItemCta(page);
  await expect(panel).toBeVisible();
  // Ссылка на похожий предмет ниже экрана: Tab-подобный переход фокуса прокручивает к ней.
  const link = page.locator('main a[href^="/item/"]').last();
  await link.evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight + 10);
  });
  await link.focus();
  await page.waitForTimeout(200);
  const [linkBottom, panelTop] = await page.evaluate(() => {
    const a = document.activeElement!.getBoundingClientRect();
    const p = document.querySelector("[data-sticky-cta]")!.getBoundingClientRect();
    return [a.bottom, p.top];
  });
  expect(linkBottom).toBeLessThanOrEqual(panelTop + 1);
});

test("фокус с клавиатуры: бордовая обводка по умолчанию, свои стили полей не сломаны", async ({ page }) => {
  await page.goto("/");
  // Ссылка шапки без собственного стиля фокуса — берёт общий :focus-visible.
  await page.keyboard.press("Tab");
  const link = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement!);
    return { tag: document.activeElement!.tagName, style: s.outlineStyle, color: s.outlineColor, offset: s.outlineOffset };
  });
  expect(link.tag).toBe("A");
  expect(link).toMatchObject({ style: "solid", color: "rgb(96, 36, 56)", offset: "2px" });
  // Поле подписки задаёт focus-visible:outline-offset-1 — утилита перекрывает общий стиль.
  const email = page.locator("#newsletter").getByRole("textbox", { name: "Email для подписки" });
  await expect(email).toBeVisible();
  await email.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(email).toBeFocused();
  expect(await email.evaluate((el) => getComputedStyle(el).outlineOffset)).toBe("1px");
});

test("на главной и в разделах нет счётчиков у названий и у заголовка", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
    await page.setViewportSize(viewport);
    for (const path of ["/", "/sections"]) {
      await page.goto(path);
      const section = page.locator("#collection-sections");
      await expect(section.locator(".collection-tile").first()).toBeVisible();
      await expect(section.locator(".collection-heading")).not.toContainText(/\d/);
      await expect(section.locator(".tile-name").filter({ hasText: /\s\d+$/ })).toHaveCount(0);
      if (path === "/sections") {
        await expect(section.getByRole("link", { name: "Весь каталог", exact: true })).toHaveAttribute("href", "/catalog");
      }
    }
  }
});

test("разделы коллекции на компьютере и телефоне открывают категории и ищут по каталогу", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const entry = viewport.width >= 1280
      ? page.locator("header").getByRole("link", { name: "Разделы" })
      : page.locator("#collection-sections").getByRole("link", { name: "Все разделы", exact: true });
    await entry.click();
    await expect(page).toHaveURL(/\/sections$/);
    await expect(page.getByRole("heading", { name: "Коллекция RELIQUA" })).toBeVisible();
    const tiles = page.locator(".collection-grid a");
    await expect(tiles.first()).toBeVisible();
    const category = await tiles.first().getAttribute("href");
    expect(category).toMatch(/^\/category\//);
    await tiles.first().click();
    await expect(page).toHaveURL(new URL(category!, page.url()).href);
    await page.goBack();
    const form = page.getByRole("search", { name: "Поиск по каталогу" });
    await form.getByLabel("Запрос по каталогу").fill("ваза");
    await form.getByRole("button", { name: "Найти" }).click();
    await expect(page).toHaveURL(/\/catalog\?q=/);
    await expect(page.getByLabel("Запрос по каталогу")).toHaveValue("ваза");
  }
});
