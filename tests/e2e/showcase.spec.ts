import { test, expect } from "@playwright/test";
import { loginAsOwner } from "./helpers";

test("Витрина — выбор, конфликт версий, показ и снятие предмета с главной", async ({ page }) => {
  await loginAsOwner(page);
  await page.goto("/admin/showcase");
  const home = page.getByRole("form", { name: "Главная страница" });
  const select = home.getByRole("combobox");
  const save = home.getByRole("button", { name: "Сохранить" });
  // Пишем только в свободное место тестового каталога.
  await expect(select).toHaveValue("");
  const option = await select.locator("option", { hasText: "tryasoguzki-meissen" }).getAttribute("value");
  const second = await page.context().newPage();
  const visitor = await page.context().newPage();
  await second.goto("/admin/showcase");
  const concurrent = second.getByRole("form", { name: "Главная страница" });
  await concurrent.getByRole("combobox").selectOption(option!);
  await select.selectOption(option!);
  await home.getByRole("button", { name: "Фото 2", exact: true }).click();
  const file = (await home.locator(".showcase-image img").getAttribute("src"))!.split("/").pop()!;
  await home.locator("textarea").first().fill("Тестовая подпись для витрины");
  await home.locator("textarea").last().fill("Короткая подпись");
  try {
    await save.click();
    await expect(home.getByText("Сохранено")).toBeVisible();
    await concurrent.getByRole("button", { name: "Сохранить" }).click();
    await expect(concurrent.getByRole("alert")).toContainText("уже изменились");
    await visitor.goto("/");
    await expect(visitor.locator(".featured-caption")).toContainText("Тестовая подпись для витрины");
    await expect(visitor.locator(".featured a").first()).toHaveAttribute("href", "/item/tryasoguzki-meissen");
    expect(await visitor.locator('.featured [data-slide="0"] img').getAttribute("src")).toContain(file);
    await visitor.setViewportSize({ width: 390, height: 844 });
    await expect(visitor.getByText("Короткая подпись")).toBeVisible();
    await visitor.goto("/item/tryasoguzki-meissen");
    expect(await visitor.locator('[data-slide="0"] img').getAttribute("src")).toContain(file);
    await page.reload();
    await expect(home.getByRole("button", { name: "Фото 2", exact: true })).toHaveAttribute("aria-pressed", "true");
  } finally {
    await second.close();
    await page.reload();
    await select.selectOption("");
    await save.click();
    await expect(home.getByText("Сохранено")).toBeVisible();
  }
  await visitor.goto("/");
  await expect(visitor.locator(".featured-caption")).toHaveCount(0);
  await expect(visitor.locator("h1")).toHaveText("Предметы с историей");
});

test("Обложка раздела — выбор фото и восстановление прежней обложки", async ({ page }) => {
  await loginAsOwner(page);
  await page.goto("/admin/showcase");
  await page.setViewportSize({ width: 390, height: 844 });
  const summary = page.locator("summary").filter({ hasText: "Фарфор" });
  await summary.click();
  const placement = await summary.evaluate((row) => {
    const photo = row.querySelector(".showcase-icon")!.getBoundingClientRect();
    const title = row.querySelector("strong")!.getBoundingClientRect();
    const caption = row.querySelector("span:last-of-type")!.getBoundingClientRect();
    return photo.right <= title.left && title.bottom <= caption.top && title.left === caption.left;
  });
  expect(placement).toBe(true);
  const section = page.getByRole("form", { name: "Фарфор" });
  const select = section.getByRole("combobox");
  const previous = await select.inputValue();
  const thumbnail = section.locator('.showcase-strip [aria-pressed=true]');
  const frame = await thumbnail.count() ? await thumbnail.getAttribute("aria-label") : null;
  const id = await select.locator("option", { hasText: "tryasoguzki-meissen" }).getAttribute("value");
  await select.selectOption(id!);
  await section.getByRole("button", { name: "Фото 3", exact: true }).click();
  const file = (await section.locator(".showcase-image img").getAttribute("src"))!.split("/").pop()!;
  const save = section.getByRole("button", { name: "Сохранить" });
  try {
    await save.click();
    await expect(section.getByText("Сохранено")).toBeVisible();
    const visitor = await page.context().newPage();
    await visitor.setViewportSize({ width: 390, height: 844 });
    for (const url of ["/", "/sections"]) {
      await visitor.goto(url);
      expect(await visitor.locator('.collection-tile[href="/category/farfor"] img').getAttribute("src")).toContain(file);
    }
  } finally {
    await select.selectOption(previous);
    if (frame) await section.getByRole("button", { name: frame, exact: true }).click();
    await save.click();
    await expect(section.getByText("Сохранено")).toBeVisible();
  }
});
