import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { SITEMAP_ROW_LIMIT, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";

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
 */
export async function listVisibleCategories(): Promise<TaxonomyLink[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("categories")
    .select("slug, name_ru")
    .eq("is_visible", true)
    .order("sort_order");
  return must("categories.visible", result) as TaxonomyLink[];
}

