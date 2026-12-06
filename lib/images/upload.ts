import type { SupabaseClient } from "@supabase/supabase-js";
import { UploadError, extensionFor, type PreparedImage } from "@/lib/images/prepare";

/** Публичный bucket фото предметов и обложек журнала (0003, лимиты — 0024). */
export const IMAGE_BUCKET = "item-images";

/** Загрузка подготовленного фото под prefix (items/<id> или journal/<id>); возвращает путь в bucket. */
export async function uploadPrepared(
  supabase: SupabaseClient,
  prefix: string,
  img: PreparedImage,
): Promise<string> {
  const path = `${prefix}/${crypto.randomUUID()}.${extensionFor(img.blob.type)}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, img.blob, {
    cacheControl: "31536000",
    upsert: false,
    contentType: img.blob.type,
  });
  if (error) throw new UploadError("Не удалось загрузить файл. Проверьте вход в админку и попробуйте ещё раз.");
  return path;
}
