import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { LIVE_STATUSES } from "@/lib/item-status";
import { SITEMAP_ROW_LIMIT, bestEffort, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";

export interface TaxonomyTerm {
  slug: string;
  name_ru: string;
  seo_title: string | null;
  seo_description: string | null;
  intro_ru: string | null;
  body_ru: string | null;
}

type TaxonomyTable = "categories" | "eras" | "makers";

/** `body_ru` exists only on the landing taxonomies (categories / eras). */
const TABLES_WITH_BODY: TaxonomyTable[] = ["categories", "eras"];

/**
 * Раздел / эпоха / мастер по slug: `null` — записи нет (404); сбой БД — исключение.
 * Мемоизирован на запрос: generateMetadata и страница видят один ответ.
 */
export const getTaxonomyTerm = cache(async (
  table: TaxonomyTable,
  slug: string,
): Promise<TaxonomyTerm | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const cols = TABLES_WITH_BODY.includes(table)
    ? "slug, name_ru, seo_title, seo_description, intro_ru, body_ru"
    : "slug, name_ru, seo_title, seo_description, intro_ru";
  const result = await supabase.from(table).select(cols).eq("slug", slug).maybeSingle();
  const term = mustMaybe(`${table}.bySlug`, result) as Record<string, unknown> | null;
  if (!term) return null;
  return {
    slug: term.slug as string,
    name_ru: term.name_ru as string,
    seo_title: (term.seo_title as string | null) ?? null,
    seo_description: (term.seo_description as string | null) ?? null,
    intro_ru: (term.intro_ru as string | null) ?? null,
    body_ru: (term.body_ru as string | null) ?? null,
  };
});

/** Slug справочника для generateStaticParams / sitemap — постранично, без усечения. */
export async function getTaxonomySlugs(table: TaxonomyTable): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string }>(
    `${table}.slugs`,
    (from, to) => supabase.from(table).select("slug").order("slug").range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => r.slug);
}

export interface TaxonomyLink {
  slug: string;
  name_ru: string;
}

/**
 * Разделы коллекции для витрины — только помеченные `is_visible`.
 * Скрытый раздел остаётся в БД: его предметы и лендинг /category/<slug>
 * продолжают работать, он просто не показывается в списках и меню.
 * Мемоизирован на запрос: главная и подвал (layout) читают его один раз.
 */
export const listVisibleCategories = cache(async (): Promise<TaxonomyLink[]> => {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("categories")
    .select("slug, name_ru")
    .eq("is_visible", true)
    .order("sort_order").order("slug");
  return must("categories.visible", result) as TaxonomyLink[];
});

/**
 * Разделы для подвала. Best-effort: подвал рисует layout витрины, и сбой БД здесь уронил бы
 * каждую страницу — при сбое колонки «Разделы» нет, сбой в логе (см. `bestEffort`).
 */
export function listFooterCategories(): Promise<TaxonomyLink[]> {
  return bestEffort(() => listVisibleCategories(), []);
}

export interface LandingStat {
  /** Опубликованных предметов (`in_stock`, `reserved`, `sold`). */
  count: number;
  /** Самый поздний `updated_at` среди них (ISO). */
  lastModified: string;
}

export interface LandingStats {
  category: Map<string, LandingStat>;
  era: Map<string, LandingStat>;
  maker: Map<string, LandingStat>;
}

type LandingMaker = { slug: string; show_in_store: boolean };
type LandingRow = {
  updated_at: string;
  category: { slug: string } | { slug: string }[] | null;
  era: { slug: string } | { slug: string }[] | null;
  maker: LandingMaker | LandingMaker[] | null;
};

function slugOf(v: LandingRow["category"]): string | null {
  const one = Array.isArray(v) ? v[0] : v;
  return one?.slug ?? null;
}

/**
 * Число опубликованных предметов и дата последней правки у каждого раздела, эпохи и мастера —
 * для sitemap (лендинг без предметов туда не попадает, §8). Один постраничный запрос по
 * предметам; сбой — исключение.
 */
export async function getLandingStats(): Promise<LandingStats> {
  const stats: LandingStats = { category: new Map(), era: new Map(), maker: new Map() };
  if (!isSupabaseConfigured) return stats;
  const supabase = createStaticClient();
  const rows = await fetchAllRows<LandingRow>(
    "items.landingStats",
    (from, to) =>
      supabase
        .from("items")
        .select("updated_at, category:categories(slug), era:eras(slug), maker:makers(slug, show_in_store)")
        .in("status", LIVE_STATUSES)
        .order("id")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  for (const row of rows) {
    const maker = Array.isArray(row.maker) ? row.maker[0] : row.maker;
    for (const kind of ["category", "era", "maker"] as const) {
      if (kind === "maker" && !maker?.show_in_store) continue;
      const slug = slugOf(row[kind]);
      if (!slug) continue;
      const prev = stats[kind].get(slug);
      stats[kind].set(slug, {
        count: (prev?.count ?? 0) + 1,
        lastModified:
          prev && Date.parse(prev.lastModified) >= Date.parse(row.updated_at)
            ? prev.lastModified
            : row.updated_at,
      });
    }
  }
  return stats;
}
