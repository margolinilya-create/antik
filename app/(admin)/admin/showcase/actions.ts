"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const selection = z.object({
  categoryId: z.string().uuid().nullable(),
  itemId: z.string().uuid().nullable(),
  imageId: z.string().uuid().nullable(),
  caption: z.string().trim().max(220),
  mobile: z.string().trim().max(110),
  version: z.string().datetime({ offset: true }).nullable(),
}).strict().refine((v) =>
  Boolean(v.itemId) === Boolean(v.imageId) && (!v.mobile || v.caption)
  && ((!v.categoryId && v.itemId) || (!v.caption && !v.mobile)));

const conflict = "Настройки уже изменились. Обновите страницу и проверьте выбор.";

export async function saveShowcase(input: z.infer<typeof selection>) {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const parsed = selection.safeParse(input);
  if (!parsed.success) return { error: "Проверьте выбранный предмет, фотографию и подписи." };
  const { categoryId, itemId, imageId, caption, mobile, version } = parsed.data;
  const db = await createClient();
  const slot = categoryId ?? "home";
  const values = { item_id: itemId, image_id: imageId, caption_ru: caption, mobile_caption_ru: mobile };
  // RLS проверяет наличие, раздел и принадлежность фотографии в момент самой записи.
  const mutation = version
    ? db.from("storefront_slots").update(values).eq("slot", slot).eq("updated_at", version)
    : db.from("storefront_slots").insert({ slot, category_id: categoryId, ...values });
  const { data, error } = await mutation.select("updated_at").maybeSingle();
  if (error?.code === "23505" || (!error && !data)) return { error: conflict };
  if (error) return { error: "Не удалось сохранить. Проверьте доступность предмета и фотографии." };
  revalidatePath("/");
  if (categoryId) revalidatePath("/sections");
  else revalidatePath("/(storefront)/item/[slug]", "page");
  revalidatePath("/admin/showcase");
  return { version: data!.updated_at as string };
}
