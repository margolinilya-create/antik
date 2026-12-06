import type { Page } from "@playwright/test";

/**
 * Каталог живой: предметы продаются и добавляются, поэтому тесты не
 * привязываются к конкретным slug'ам, а берут первый предмет из каталога.
 */
export async function firstItemPath(page: Page): Promise<string> {
  await page.goto("/catalog");
  const href = await page
    .locator('a[href^="/item/"]')
    .first()
    .getAttribute("href");
  if (!href) throw new Error("В каталоге нет ни одного предмета");
  return href;
}

/** Слово из названия первого предмета — заведомо находимый поисковый запрос. */
export async function searchableTerm(page: Page): Promise<string> {
  await page.goto("/catalog");
  const title = (await page.locator('a[href^="/item/"] h3, a[href^="/item/"]').first().innerText())
    .replace(/[«»"'.,]/g, " ");
  const word = title
    .split(/\s+/)
    .filter((w) => /^[А-Яа-яЁёA-Za-z]{5,}$/.test(w))
    .sort((a, b) => b.length - a.length)[0];
  if (!word) throw new Error(`Не удалось выбрать слово из названия: ${title}`);
  return word;
}

/** Первая статья журнала — тексты живые, slug не фиксируем. */
export async function firstJournalPath(page: Page): Promise<string> {
  await page.goto("/journal");
  const href = await page.locator('a[href^="/journal/"]').first().getAttribute("href");
  if (!href) throw new Error("В журнале нет ни одной статьи");
  return href;
}

/** Прокрутить карточку предмета так, чтобы блок кнопок (#item-cta) ушёл вверх за экран. */
export async function scrollPastItemCta(page: Page): Promise<void> {
  const cta = page.locator("#item-cta");
  // Сначала блок в кадре, затем мимо него: IntersectionObserver срабатывает на смену пересечения.
  await cta.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await cta.evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 200);
  });
}
