import type { Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isLocalSupabaseUrl, resolveNextEnv } from "./env-guard";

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
  // Статьи e2e админки (e2e-*) живут секунды — спеки витрины их не выбирают.
  const href = await page
    .locator('a[href^="/journal/"]:not([href^="/journal/e2e-"])')
    .first()
    .getAttribute("href");
  if (!href) throw new Error("В журнале нет ни одной статьи");
  return href;
}

/** Прокрутить карточку предмета так, чтобы блок кнопок (#item-cta) ушёл вверх за экран. */
export async function scrollPastItemCta(page: Page): Promise<void> {
  // Одиночный прыжок мимо блока: проверяет и случай, когда IntersectionObserver молчит.
  await page.locator("#item-cta").evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 200);
  });
}

/** Локальный владелец из supabase/seed.fixtures.sql — существует только в локальном стеке. */
export const OWNER = { email: "owner@reliqua.test", password: "reliqua-local-only" } as const;

export async function loginAsOwner(page: Page): Promise<void> {
  await page.goto("/login?next=/admin");
  await page.locator('input[name="email"]').fill(OWNER.email);
  await page.locator('input[name="password"]').fill(OWNER.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await page.waitForURL((u) => u.pathname === "/admin");
}

/**
 * Анонимный клиент локального Supabase — для подготовки данных, как это сделал бы
 * посетитель сайта (заявка, подписка). Удалённую БД не трогаем (CLAUDE.md §12).
 */
export function anonClient(): SupabaseClient {
  const url = resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key = resolveNextEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!url || !key) throw new Error("Нет NEXT_PUBLIC_SUPABASE_URL / ANON_KEY локального стека");
  if (!isLocalSupabaseUrl(url) && process.env.E2E_ALLOW_REMOTE !== "1") {
    throw new Error(`e2e админки пишут только в локальный Supabase, а не в ${url}`);
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

/**
 * Прямой адрес файла в локальном Storage (object endpoint) — проверить, что файл есть или удалён.
 * Фото админка загружает в локальный стек, поэтому база — локальный NEXT_PUBLIC_SUPABASE_URL.
 */
export function localStorageObjectUrl(storagePath: string): string {
  const url = resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL");
  if (!url) throw new Error("Нет NEXT_PUBLIC_SUPABASE_URL локального стека");
  if (!isLocalSupabaseUrl(url) && process.env.E2E_ALLOW_REMOTE !== "1") {
    throw new Error(`e2e админки читают только локальный Storage, а не ${url}`);
  }
  return `${url.replace(/\/$/, "")}/storage/v1/object/public/item-images/${storagePath}`;
}
