import type { Metadata } from "next";
import { countPages, parsePage } from "@/lib/pagination";
import { pageMeta } from "@/lib/seo/meta";

/** Предметов на странице каталога. */
export const CATALOG_PAGE_SIZE = 24;

export type CatalogSearchParams = Record<string, string | string[] | undefined>;

const TITLE = "Каталог антиквариата";
// Без «в наличии» (в каталоге и проданные) и без «цены» (фасета цены нет) — §2.4.
const DESCRIPTION =
  "Каталог галереи RELIQUA: фарфор, стекло, серебро, мебель, живопись, иконы. Фильтры по разделу и материалу. Каждый предмет — в единственном экземпляре.";

/** Фасеты, у которых есть свой лендинг: `/catalog?category=x` — тот же набор, что `/category/x`. */
const LANDING_FACETS = ["category", "era", "maker"] as const;
/** Фасеты без лендинга. */
const OTHER_FACETS = ["material", "condition"] as const;
/** Параметры без фасета: пустыми ничего не фильтруют (search_items: `nullif(…, '')`). */
const BLANK_IS_ABSENT = ["q", "price_min", "price_max"] as const;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NOINDEX = { index: false, follow: true } as const;

/** Параметр адреса пуст: нет его или строка из пробелов (`?material=`). Общий для метаданных и страницы каталога. */
export function isBlank(v: string | string[] | undefined): boolean {
  return v === undefined || (typeof v === "string" && v.trim() === "");
}

function catalogTitle(page: number): string {
  return page > 1 ? `${TITLE} — страница ${page}` : TITLE;
}

/** У страницы без индексируемой цели нет ни canonical, ни og:url. */
export function noindexCatalogMetadata(page: number): Metadata {
  return pageMeta({ path: null, title: catalogTitle(page), description: DESCRIPTION, robots: NOINDEX });
}

/**
 * Canonical и robots страницы каталога (CLAUDE.md §8, «Каталог»). Чистая функция: `sp` —
 * searchParams страницы, `total` — сколько предметов нашёл тот же запрос, что рисует страницу.
 *
 * - без фильтров: страница 1 → `/catalog`, страница N ≥ 2 → `/catalog?page=N` («— страница N»);
 * - `sort` и служебные метки (utm_*, yclid…) canonical не меняют;
 * - один из `category` / `era` / `maker` → canonical на лендинг. Видимость производителя
 *   дополнительно проверяет generateMetadata страницы перед выдачей этой ссылки;
 * - фасет без лендинга, любая комбинация фасетов, `q` → `noindex, follow` без canonical;
 * - страница за последней, фасет лендинга без предметов или с кривым slug → `noindex, follow`.
 *
 * Disallow в robots.txt для фасетов нет: робот должен увидеть и canonical, и noindex.
 */
export function catalogMetadata(sp: CatalogSearchParams, total: number): Metadata {
  const page = parsePage(sp.page);
  const meta = (path: string) => pageMeta({ path, title: catalogTitle(page), description: DESCRIPTION });

  // Пустой фасет без лендинга (`?material=`) ничего не фильтрует — как отсутствующий (страница тоже его
  // не передаёт). Пустой фасет лендинга (`?category=`) — по-прежнему кривой slug → noindex.
  const landing = LANDING_FACETS.filter((k) => sp[k] !== undefined);
  const filtered =
    OTHER_FACETS.some((k) => !isBlank(sp[k])) || BLANK_IS_ABSENT.some((k) => !isBlank(sp[k]));
  if (filtered || landing.length > 1) return noindexCatalogMetadata(page);
  if (page > countPages(total, CATALOG_PAGE_SIZE)) return noindexCatalogMetadata(page);

  if (landing.length === 1) {
    const key = landing[0];
    const slug = sp[key];
    if (typeof slug !== "string" || !SLUG.test(slug) || total === 0) return noindexCatalogMetadata(page);
    return meta(`/${key}/${slug}`);
  }

  return meta(page > 1 ? `/catalog?page=${page}` : "/catalog");
}
