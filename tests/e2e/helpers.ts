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

/** Вошедший без роли админа (роль viewer) из supabase/seed.fixtures.sql — только локальный стек. */
export const VIEWER = { email: "viewer@reliqua.test", password: "reliqua-local-only" } as const;

export async function loginAsOwner(page: Page): Promise<void> {
  await page.goto("/login?next=/admin");
  await page.locator('input[name="email"]').fill(OWNER.email);
  await page.locator('input[name="password"]').fill(OWNER.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await page.waitForURL((u) => u.pathname === "/admin");
}

function localSupabaseUrl(): string {
  const url = resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL");
  if (!url || !isLocalSupabaseUrl(url)) throw new Error("Для E2E нужен локальный NEXT_PUBLIC_SUPABASE_URL");
  return url;
}

/** Локальный клиент с правами гостя. */
export function anonClient(): SupabaseClient {
  const url = localSupabaseUrl();
  const key = resolveNextEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!key) throw new Error("Нет NEXT_PUBLIC_SUPABASE_ANON_KEY локального стека");
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Подготовка данных только в тестовом стеке с seed.fixtures.sql. */
export function intakeFixtureClient(): SupabaseClient {
  const url = localSupabaseUrl();
  const key = resolveNextEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!key) throw new Error("Нет ключа локального стека");
  return createClient(url, key, {
    auth: { persistSession: false },
    global: { headers: { "x-reliqua-intake": "1".repeat(64) } },
  });
}

/**
 * Прямой адрес файла в локальном Storage (object endpoint) — проверить, что файл есть или удалён.
 * Фото админка загружает в локальный стек, поэтому база — локальный NEXT_PUBLIC_SUPABASE_URL.
 */
export function localStorageObjectUrl(storagePath: string): string {
  const url = localSupabaseUrl();
  return `${url.replace(/\/$/, "")}/storage/v1/object/public/item-images/${storagePath}`;
}

export type LandingKind = "category" | "era" | "maker";

/**
 * Лендинги локального стека с числом опубликованных предметов — посчитано по данным, как их видит
 * посетитель (anon), без привязки к демо-slug'ам. Пустой лендинг — `noindex` и вне sitemap.
 */
export async function landingCounts(): Promise<{ kind: LandingKind; slug: string; count: number }[]> {
  const db = anonClient();
  const tables = { category: "categories", era: "eras", maker: "makers" } as const;
  const [items, ...terms] = await Promise.all([
    db
      .from("items")
      .select("category:categories(slug), era:eras(slug), maker:makers(slug)")
      .in("status", ["in_stock", "reserved", "sold"]),
    ...Object.values(tables).map((t) => db.from(t).select("slug")),
  ]);
  if (items.error) throw new Error(`items: ${items.error.message}`);
  const out: { kind: LandingKind; slug: string; count: number }[] = [];
  (Object.keys(tables) as LandingKind[]).forEach((kind, i) => {
    const res = terms[i];
    if (res.error) throw new Error(`${tables[kind]}: ${res.error.message}`);
    for (const { slug } of res.data as { slug: string }[]) {
      const count = (items.data as unknown as Record<LandingKind, { slug: string } | null>[]).filter(
        (row) => row[kind]?.slug === slug,
      ).length;
      out.push({ kind, slug, count });
    }
  });
  return out;
}
