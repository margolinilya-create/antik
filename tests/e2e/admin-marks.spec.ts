import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { anonClient, loginAsOwner } from "./helpers";

// Админка справочника марок (план 2), только локальный стек. Путь владельца: справочник
// фабрики опубликован → источник → марка с текстом и источником → «Проверено и опубликовать» →
// страница марки на сайте → марка на предмете («Клеймо») → черновик снова 404. В конце всё
// возвращается: марку снимаем с предмета и удаляем, источник удаляем, фабрику — в черновик.
//
// Фабрика — существующий мастер (не faberge: его страницу снимает visual.spec), чтобы не менять
// число брендов в /brands. Предмет — не первый в каталоге: первый снимают визуальные тесты.

test.describe.configure({ mode: "serial" });

const TS = Date.now();
const MARK_NAME = `e2e марка ${TS}`;
const MARK_SLUG = `e2e-mark-${TS}`;
const SOURCE_TITLE = `e2e источник ${TS}`;
const DESCRIPTION = "Марка для проверки админки справочника. ".repeat(10);

async function pickFactory() {
  const { data, error } = await anonClient()
    .from("makers")
    .select("id, slug, name_ru")
    .neq("slug", "faberge")
    .order("slug", { ascending: false })
    .limit(1);
  if (error || !data?.[0]) throw new Error("нет мастера в локальной БД");
  return data[0] as { id: string; slug: string; name_ru: string };
}

async function pickItem() {
  const { data, error } = await anonClient()
    .from("items")
    .select("id, slug")
    .eq("status", "in_stock")
    .order("slug", { ascending: false })
    .limit(1);
  if (error || !data?.[0]) throw new Error("нет предмета в наличии в локальной БД");
  return data[0] as { id: string; slug: string };
}

async function setFactoryStatus(page: Page, factoryId: string, status: "Опубликовано" | "Черновик") {
  await page.goto(`/admin/factories/${factoryId}`);
  const form = page.locator("section", { has: page.getByRole("heading", { name: "Справочные поля" }) });
  await form.getByLabel("Статус справочника").selectOption({ label: status });
  await form.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(form.getByRole("status")).toHaveText("Сохранено");
}

test("справочник марок: фабрика, источник, марка, публикация, клеймо предмета, черновик — 404", async ({ page, request }) => {
  // В этот сценарий входят ожидание регенерации страницы и удаление тестовых данных.
  test.setTimeout(60_000);
  const factory = await pickFactory();
  const item = await pickItem();
  page.on("dialog", (d) => d.accept());
  await loginAsOwner(page);

  // 1. Справочник фабрики опубликован.
  await page.goto("/admin/taxonomy");
  await page.locator(`[data-term="makers:${factory.slug}"]`).getByRole("link", { name: "Справочник →" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/factories/${factory.id}$`));
  await setFactoryStatus(page, factory.id, "Опубликовано");

  // 2. Источник.
  await page.goto("/admin/sources");
  const newSource = page.locator("section", { has: page.getByRole("heading", { name: "Новый источник" }) });
  await newSource.getByLabel("Название").fill(SOURCE_TITLE);
  await newSource.getByLabel("Ссылка").fill("ftp://bad");
  await newSource.getByRole("button", { name: "Добавить источник" }).click();
  await expect(newSource.getByText("Ссылка: адрес http(s)://…").first()).toBeVisible();
  await newSource.getByLabel("Ссылка").fill("https://example.org/marks");
  await newSource.getByRole("button", { name: "Добавить источник" }).click();
  await expect(newSource.getByRole("status")).toHaveText("Сохранено");

  // 3. Марка: создание → редактор.
  await page.goto("/admin/marks/new");
  await page.getByLabel("Фабрика").selectOption(factory.id);
  await page.getByLabel("Название марки").fill(MARK_NAME);
  await page.getByLabel("Адрес (slug)").fill(MARK_SLUG);
  await page.getByLabel("Год от").fill("1900");
  await page.getByLabel("Год до").fill("1850");
  await page.getByRole("button", { name: "Создать марку" }).click();
  await expect(page.getByText("«Год до» не может быть раньше «Год от»").first()).toBeVisible();
  await page.getByLabel("Год до").fill("1920");
  await page.getByLabel("Как выглядит (описание)").fill(DESCRIPTION);
  await page.getByRole("button", { name: "Создать марку" }).click();
  await page.waitForURL(/\/admin\/marks\/[0-9a-f-]{36}\/edit$/);
  const markEditUrl = page.url();

  // 4. Источник марки и публикация.
  const sources = page.locator("section", { has: page.getByRole("heading", { name: "Источники" }) });
  await sources.locator('select[name="source_id"]').selectOption({ label: SOURCE_TITLE });
  await sources.getByRole("button", { name: "+ Добавить источник" }).click();
  await expect(sources.locator("li", { hasText: SOURCE_TITLE })).toBeVisible();
  await page.getByRole("button", { name: "Проверено и опубликовать" }).click();
  await expect(page.getByText("Статус: Опубликовано")).toBeVisible();

  const markPath = `/marki/${factory.slug}/${MARK_SLUG}`;
  const published = await request.get(markPath);
  expect(published.status()).toBe(200);
  await page.goto(markPath);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(MARK_NAME);

  // 5. Марка на предмете → «Клеймо» в карточке предмета.
  await page.goto(`/admin/items/${item.id}/edit`);
  await page.getByRole("tab", { name: "Марки и клейма" }).click();
  const marks = page.locator("section", { has: page.getByRole("heading", { name: "Марки и клейма" }) });
  await marks.getByLabel("Добавить марку").selectOption({ label: `${factory.name_ru} — ${MARK_NAME}` });
  await marks.getByRole("button", { name: "Добавить", exact: true }).click();
  await marks.getByRole("button", { name: "Сохранить марки" }).click();
  await expect(marks.getByRole("status")).toHaveText("Сохранено");
  await page.goto(`/item/${item.slug}`);
  const stamp = page.locator("section", { has: page.getByRole("heading", { name: "Клеймо" }) });
  await expect(stamp.locator(`a[href="${markPath}"]`)).toBeVisible();

  // 6. Черновик — анониму 404.
  await page.goto(markEditUrl);
  await page.getByRole("button", { name: "В черновик" }).click();
  await expect(page.getByText("Статус: Черновик")).toBeVisible();
  // revalidatePath сбрасывает кеш, а страница пересобирается при следующем заходе: первый ответ
  // после сброса может быть ещё прежним — ждём 404, а не проверяем один запрос.
  await expect.poll(async () => (await request.get(markPath)).status(), { timeout: 15_000 }).toBe(404);

  // Уборка: предмет без марки, марка и источник удалены, фабрика — снова черновик.
  await page.goto(`/admin/items/${item.id}/edit`);
  await page.getByRole("tab", { name: "Марки и клейма" }).click();
  await marks.getByRole("button", { name: "Убрать" }).click();
  await marks.getByRole("button", { name: "Сохранить марки" }).click();
  await expect(marks.getByRole("status")).toHaveText("Сохранено");

  await page.goto(markEditUrl);
  await page.getByRole("button", { name: "Удалить марку" }).click();
  await page.waitForURL(/\/admin\/marks$/);

  await page.goto(`/admin/sources?q=${encodeURIComponent(SOURCE_TITLE)}`);
  const row = page.locator(`[data-source-row="${SOURCE_TITLE}"]`);
  await row.locator("summary").click();
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0);

  await setFactoryStatus(page, factory.id, "Черновик");
});

test("используемый источник не удаляется: текст называет число ссылок", async ({ page }) => {
  const factory = await pickFactory();
  const title = `e2e занятый источник ${TS}`;
  page.on("dialog", (d) => d.accept());
  await loginAsOwner(page);
  await page.goto("/admin/sources");
  const newSource = page.locator("section", { has: page.getByRole("heading", { name: "Новый источник" }) });
  await newSource.getByLabel("Название").fill(title);
  await newSource.getByRole("button", { name: "Добавить источник" }).click();
  await expect(newSource.getByRole("status")).toHaveText("Сохранено");

  await page.goto(`/admin/factories/${factory.id}`);
  const sources = page.locator("section", { has: page.getByRole("heading", { name: "Источники" }) });
  await sources.locator('select[name="source_id"]').selectOption({ label: title });
  await sources.getByRole("button", { name: "+ Добавить источник" }).click();
  await expect(sources.locator("li", { hasText: title })).toBeVisible();

  await page.goto(`/admin/sources?q=${encodeURIComponent(title)}`);
  const row = page.locator(`[data-source-row="${title}"]`);
  await row.locator("summary").click();
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row.getByRole("alert")).toHaveText(
    "Источник используется (1 ссылка) — сначала уберите его из марок, фабрик, надписей и терминов словаря.",
  );

  // Уборка: связь с фабрикой, затем сам источник.
  await page.goto(`/admin/factories/${factory.id}`);
  await sources.locator("li", { hasText: title }).getByRole("button", { name: "Убрать" }).click();
  // Источник снова в списке «добавить» (option), а строки связи нет.
  await expect(sources.locator("li", { hasText: title })).toHaveCount(0);
  await page.goto(`/admin/sources?q=${encodeURIComponent(title)}`);
  await row.locator("summary").click();
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0);
});

for (const [path, title] of [
  ["/admin/marks", "Марки и клейма"],
  ["/admin/marks/new", "Новая марка"],
  ["/admin/factories", "Фабрики"],
  ["/admin/clues", "Датирующие надписи"],
  ["/admin/sources", "Источники"],
]) {
  test(`a11y: ${path}`, async ({ page }) => {
    await loginAsOwner(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveTitle(`${title} — админка RELIQUA`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(
      serious,
      JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), null, 2),
    ).toEqual([]);
  });
}
