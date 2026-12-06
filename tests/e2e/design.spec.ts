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

test("главная на телефоне: стрелка в «Весь каталог →» и соседях не переносится на вторую строку", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  for (const name of ["Весь каталог →", "Все имена →", "Все статьи →"]) {
    const link = page.getByRole("link", { name, exact: true });
    if ((await link.count()) === 0) continue; // раздела нет в снимке витрины
    const lines = await link.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    expect(lines, name).toBe(1);
  }
});

test("«Разделы коллекции» на телефоне: нечётная последняя плитка на всю ширину, без пустой ячейки", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  const section = page.locator("section").filter({ hasText: "Разделы коллекции" });
  const tiles = section.locator('a[href^="/category/"]');
  const n = await tiles.count();
  test.skip(n % 2 === 0, "разделов чётное число — пустой ячейки нет");
  const [last, grid] = await tiles.last().evaluate((el) => [
    Math.round(el.getBoundingClientRect().width),
    Math.round(el.parentElement!.getBoundingClientRect().width),
  ]);
  expect(last).toBeGreaterThan(grid * 0.9);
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

test("фокус с клавиатуры: бронзовая обводка по умолчанию, свои стили полей не сломаны", async ({ page }) => {
  await page.goto("/");
  // Ссылка шапки без собственного стиля фокуса — берёт общий :focus-visible.
  await page.keyboard.press("Tab");
  const link = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement!);
    return { tag: document.activeElement!.tagName, style: s.outlineStyle, color: s.outlineColor, offset: s.outlineOffset };
  });
  expect(link.tag).toBe("A");
  expect(link).toMatchObject({ style: "solid", color: "rgb(128, 102, 69)", offset: "2px" });
  // Поле подписки задаёт focus-visible:outline-offset-1 — утилита перекрывает общий стиль.
  const email = page.locator('footer input[name="email"]');
  await email.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await email.evaluate((el) => getComputedStyle(el).outlineOffset)).toBe("1px");
});
