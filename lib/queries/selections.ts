import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createStaticClient } from "@/lib/supabase/static";
import { must } from "@/lib/queries/result";
import { orderImages } from "@/lib/images/order";
import { selections } from "@/lib/seo/selections";
import type { ItemListRow } from "@/types/database";

type Row = Omit<ItemListRow, "category" | "maker" | "era" | "image"> & {
  maker: { name_ru: string } | null;
  category: { name_ru: string } | null;
  images: NonNullable<ItemListRow["image"]>[];
};

const slugs = [...new Set(selections.flatMap((s) => s.members))];

export const selectionStock = cache(async (): Promise<ItemListRow[]> => {
  if (!isSupabaseConfigured) return [];
  const result = await createStaticClient().from("items")
    .select("id, slug, title_ru, subtitle_ru, price, currency, price_on_request, status, maker:makers(name_ru), category:categories(name_ru), images:item_images(storage_path, alt_ru, width, height, blurhash, blur_data_url, sort_order, is_primary)")
    .eq("status", "in_stock").in("slug", slugs);
  const rows = must("items.selections", result) as unknown as Row[];
  return rows.flatMap(({ maker, category, images, ...row }) => {
    const image = orderImages(images ?? [])[0];
    if (!image || row.status !== "in_stock") return [];
    return [{ ...row, maker: maker?.name_ru ?? null, category: category?.name_ru ?? null, era: null, image }];
  });
});
