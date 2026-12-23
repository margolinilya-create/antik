import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { orderImages } from "@/lib/images/order";
import { LIVE_STATUSES } from "@/lib/item-status";
import { SITEMAP_ROW_LIMIT, bestEffort, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";
import type {
  ItemDetail,
  ItemListRow,
  SearchResult,
  Facets,
} from "@/types/database";

const EMPTY_FACETS: Facets = {
  categories: [],
  eras: [],
  makers: [],
  materials: [],
  price: null,
};

/** Опубликованные статусы: предмет виден на витрине (проданные тоже, §2.2). */

export interface SearchFilters {
  q?: string;
  category?: string;
  era?: string;
  maker?: string;
  material?: string;
  condition?: string;
  price_min?: number;
  price_max?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "relevance";
  limit?: number;
  offset?: number;
}

/**
 * Faceted search via the single `search_items` RPC. Сбой БД — исключение (не «каталог пуст»);
 * пустой `items` — обычный пустой результат.
 */
export async function searchItems(filters: SearchFilters): Promise<SearchResult> {
  if (!isSupabaseConfigured) {
    return { items: [], total: 0, facets: EMPTY_FACETS };
  }
  const supabase = createStaticClient();
  const result = await supabase.rpc("search_items", { filters });
  return must("items.search", result) as unknown as SearchResult;
}

/** All published slugs for generateStaticParams / sitemap — постранично, без усечения. */
export async function getPublishedSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  return fetchAllRows(
    "items.slugs",
    (from, to) =>
      supabase
        .from("items")
        .select("slug, updated_at")
        .in("status", LIVE_STATUSES)
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
}

/**
 * Предметы лендинга раздела / эпохи / мастера. Мемоизирован на запрос (аргументы — примитивы):
 * generateMetadata (robots по `total`) и страница видят один ответ. Сбой — исключение.
 */
export const getLandingItems = cache(
  (kind: "category" | "era" | "maker", slug: string): Promise<SearchResult> =>
    searchItems({ [kind]: slug, limit: 48 }),
);

/**
 * Страница каталога: тот же запрос для generateMetadata (canonical и robots зависят от `total`)
 * и для страницы. Ключ — JSON фильтров: `cache()` сравнивает аргументы по значению только у примитивов.
 */
export const searchCatalog = cache(
  async (filtersJson: string): Promise<SearchResult> => {
    const result = await searchItems(JSON.parse(filtersJson) as SearchFilters);
    if (!result.items.length) return result;
    // search_items не возвращает датировку. Читаем её одним запросом для всей страницы.
    // При сбое по-прежнему выводим эпоху из основного ответа.
    return bestEffort<SearchResult>(async () => {
      const rows = must("catalog.dating", await createStaticClient().from("items")
        .select("id, year_made_text")
        .in("id", result.items.map((item) => item.id)));
      const dates = new Map(rows.map((row) => [row.id, row.year_made_text]));
      return {
        ...result,
        items: result.items.map((item) => ({ ...item, year_made_text: dates.get(item.id) ?? null })),
      };
    }, result);
  },
);

export interface SitemapItem {
  status: ItemListRow["status"];
  slug: string;
  updated_at: string;
  /** Пути фото в bucket в порядке витрины (обложка первой). */
  images: string[];
}

type SitemapItemRow = {
  status: ItemListRow["status"];
  slug: string;
  updated_at: string;
  images: { storage_path: string; sort_order: number | null; is_primary: boolean | null }[] | null;
};

/** Опубликованные предметы для sitemap: slug, дата правки и фото — постранично, без усечения. */
export async function getSitemapItems(): Promise<SitemapItem[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<SitemapItemRow>(
    "items.sitemap",
    (from, to) =>
      supabase
        .from("items")
        .select("slug, updated_at, status, images:item_images(storage_path, sort_order, is_primary)")
        .in("status", LIVE_STATUSES)
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => ({
    slug: r.slug,
    status: r.status,
    updated_at: r.updated_at,
    images: orderImages(r.images ?? []).map((i) => i.storage_path),
  }));
}

/**
 * Single item detail by slug, with joined taxonomy + images. `null` — предмета нет (404);
 * сбой БД — исключение. Мемоизирован на запрос: generateMetadata и страница видят один ответ.
 */
export const getItemBySlug = cache(async (slug: string): Promise<ItemDetail | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const result = await supabase
    .from("items")
    .select(
      `id, slug, title_ru, subtitle_ru, description_ru, condition, condition_note_ru,
       provenance_ru, year_made_text, year_made_from, year_made_to, length_mm, height_mm, width_mm, depth_mm, diameter_mm,
       weight_g, price, currency, price_on_request, status, seo_title, seo_description,
       updated_at,
       category:categories(slug, name_ru),
       era:eras(slug, name_ru),
       maker:makers(slug, name_ru, name_en, show_in_store, reference_status),
       materials:item_materials(materials(slug, name_ru)),
       techniques:item_techniques(techniques(slug, name_ru)),
       images:item_images(id, storage_path, alt_ru, width, height, blurhash, blur_data_url, sort_order, is_primary)`,
    )
    .eq("slug", slug)
    .maybeSingle();

  const data = mustMaybe("items.bySlug", result);
  if (!data) return null;

  // Flatten Supabase's nested join shape into our ItemDetail.
  const row = data as Record<string, unknown>;
  return {
    ...(row as object),
    category: pickOne(row.category),
    era: pickOne(row.era),
    maker: pickOne(row.maker),
    materials: flattenJoin(row.materials, "materials"),
    techniques: flattenJoin(row.techniques, "techniques"),
    images: orderImages((row.images as ItemDetail["images"]) ?? []),
  } as ItemDetail;
});

function pickOne<T>(value: unknown): T | null {
  if (!value) return null;
  return (Array.isArray(value) ? (value[0] ?? null) : value) as T;
}

function flattenJoin<T>(value: unknown, key: string): T[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (entry as Record<string, unknown>)[key])
    .filter(Boolean) as T[];
}

export type { ItemListRow };
