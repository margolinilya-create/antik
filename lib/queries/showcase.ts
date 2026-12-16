import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { bestEffort, must, mustMaybe } from "./result";

type Cover = {
  category_slug: string | null;
  item_slug: string;
  image_id: string;
  storage_path: string;
  caption_ru: string;
  mobile_caption_ru: string;
};

export const showcaseCovers = cache(async (): Promise<Cover[]> => {
  if (!isSupabaseConfigured) return [];
  return must("showcase.covers", await createStaticClient().rpc("storefront_covers")) as Cover[];
});

// Карточке нужен только ракурс выбранного предмета, без запроса всей коллекции.
export async function openingImage(itemId: string) {
  if (!isSupabaseConfigured) return null;
  return bestEffort(async () => {
    const row = mustMaybe<{ image_id: string | null }>("showcase.opening", await createStaticClient().from("storefront_slots")
      .select("image_id").eq("slot", "home").eq("item_id", itemId).maybeSingle());
    return row?.image_id ?? null;
  }, null);
}
