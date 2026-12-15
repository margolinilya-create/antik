import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { LIVE_STATUSES } from "@/lib/item-status";
import type { FacetValue } from "@/types/database";
import { SITEMAP_ROW_LIMIT, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";

export interface Maker {
  id: string;
  slug: string;
  name_ru: string;
  name_en: string | null;
  country: string | null;
  founded: string | null;
  tagline_ru: string | null;
  bio_ru: string | null;
  seo_title: string | null;
  seo_description: string | null;
  is_featured: boolean;
  /** false — фабрика только в справочнике (/marki): /maker/<slug> отвечает 308 на /marki/<slug>. */
  show_in_store: boolean;
}

export interface BrandListItem extends Maker {
  item_count: number;
}

const SELECT =
  "id, slug, name_ru, name_en, country, founded, tagline_ru, bio_ru, seo_title, seo_description, is_featured, show_in_store";

/**
 * All brand makers (those with a written profile), with visible-item counts.
 * Сбой любого из двух запросов — исключение (не пустой список и не нулевые счётчики).
 */
export async function listBrands(): Promise<BrandListItem[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const [makers, items] = await Promise.all([
    supabase
      .from("makers")
      .select(SELECT)
      .not("bio_ru", "is", null)
      .eq("show_in_store", true)
      .order("is_featured", { ascending: false })
      .order("name_ru")
      .then((result) => must("makers.brands", result) as Maker[]),
    fetchAllRows<{ maker_id: string }>(
      "makers.brandItemCounts",
      (from, to) =>
        supabase
          .from("items")
          .select("maker_id")
          .in("status", LIVE_STATUSES)
          .not("maker_id", "is", null)
          .order("id")
          .range(from, to),
      SITEMAP_ROW_LIMIT,
    ),
  ]);

  const counts = new Map<string, number>();
  for (const r of items) {
    counts.set(r.maker_id, (counts.get(r.maker_id) ?? 0) + 1);
  }
  return makers.map((m) => ({
    ...m,
    item_count: counts.get(m.id) ?? 0,
  }));
}

/**
 * Мастер по slug: `null` — мастера нет (404); сбой БД — исключение.
 * Мемоизирован на запрос: generateMetadata и страница видят один ответ.
 */
export const getMakerBySlug = cache(async (slug: string): Promise<Maker | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const result = await supabase
    .from("makers")
    .select(SELECT)
    .eq("slug", slug)
    .maybeSingle();
  return mustMaybe("makers.brandBySlug", result) as Maker | null;
});

/** У фильтра есть и справочные фабрики. Ссылаемся только на наполненные профили витрины. */
export async function categoryBrands(facets: FacetValue[]): Promise<FacetValue[]> {
  const candidates = facets.filter((f) => f.count > 0).sort((a, b) => b.count - a.count).slice(0, 12);
  if (!isSupabaseConfigured || !candidates.length) return [];
  const result = await createStaticClient()
    .from("makers")
    .select("slug")
    .in("slug", candidates.map((f) => f.slug))
    .eq("show_in_store", true)
    .not("bio_ru", "is", null);
  const visible = new Set(must("makers.categoryBrands", result).map((m) => m.slug));
  return candidates.filter((f) => visible.has(f.slug));
}

/** Brand slugs (with a profile) for generateStaticParams — постранично, без усечения. */
export async function getBrandSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string }>(
    "makers.brandSlugs",
    (from, to) =>
      supabase
        .from("makers")
        .select("slug")
        .not("bio_ru", "is", null)
        .eq("show_in_store", true)
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => r.slug);
}
