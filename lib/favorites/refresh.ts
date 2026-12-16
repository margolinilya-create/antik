import { isItemListRow } from "@/lib/client-storage";
import { orderImages } from "@/lib/images/order";
import { isLiveStatus, LIVE_STATUSES } from "@/lib/item-status";
import type { ItemImage, ItemListRow } from "@/types/database";

export const FAVORITES_BATCH_SIZE = 25;

export interface FavoritesRefreshResult {
  items: ItemListRow[];
  missingSlugs: string[];
}

type TaxonomyName = { name_ru: string } | { name_ru: string }[] | null;
type FavoriteRow = Omit<ItemListRow, "category" | "era" | "maker" | "image"> & {
  category: TaxonomyName;
  era: TaxonomyName;
  maker: TaxonomyName;
  images: ItemImage[] | null;
};

const FIELDS = `id, slug, title_ru, subtitle_ru, price, currency, price_on_request, status,
  category:categories(name_ru), era:eras(name_ru), maker:makers(name_ru),
  images:item_images(storage_path, alt_ru, width, height, blurhash, sort_order, is_primary)`;

function nameOf(value: TaxonomyName): string | null {
  return (Array.isArray(value) ? value[0] : value)?.name_ru ?? null;
}

/** Public fields only, through the existing anon browser client and RLS. */
export async function refreshFavorites(
  slugs: readonly string[],
  signal?: AbortSignal,
): Promise<FavoritesRefreshResult> {
  const requested = [...new Set(slugs)];
  if (requested.length === 0) return { items: [], missingSlugs: [] };
  // Пустому избранному клиент Supabase не нужен.
  signal?.throwIfAborted();
  const { createClient } = await import("@/lib/supabase/client");
  signal?.throwIfAborted();
  const supabase = createClient();
  const items: ItemListRow[] = [];

  // Keep URLs and individual responses bounded. Apply nothing if any batch fails.
  for (let offset = 0; offset < requested.length; offset += FAVORITES_BATCH_SIZE) {
    signal?.throwIfAborted();
    const batch = requested.slice(offset, offset + FAVORITES_BATCH_SIZE);
    let query = supabase.from("items").select(FIELDS).in("slug", batch).in("status", LIVE_STATUSES);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    signal?.throwIfAborted();
    if (error || !Array.isArray(data)) throw new Error("favorites.refresh");

    for (const row of data as unknown as FavoriteRow[]) {
      if (!batch.includes(row.slug) || !isLiveStatus(row.status)) continue;
      const item: ItemListRow = {
        id: row.id,
        slug: row.slug,
        title_ru: row.title_ru,
        subtitle_ru: row.subtitle_ru,
        price: row.price_on_request ? null : row.price,
        currency: row.currency,
        price_on_request: row.price_on_request,
        status: row.status,
        category: nameOf(row.category),
        era: nameOf(row.era),
        maker: nameOf(row.maker),
        image: orderImages(row.images ?? [])[0] ?? null,
      };
      if (!isItemListRow(item)) throw new Error("favorites.refresh");
      items.push(item);
    }
  }

  const published = new Set(items.map((item) => item.slug));
  return { items, missingSlugs: requested.filter((slug) => !published.has(slug)) };
}
