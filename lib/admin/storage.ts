import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { IMAGE_BUCKET } from "@/lib/images/upload";
import { logError } from "@/lib/logger";

/**
 * Удаление файлов из bucket с проверкой ответа. Storage выполняет remove() как DELETE … RETURNING
 * под RLS вызывающего и молча пропускает объекты, которых тот не видит: `{ data: [], error: null }`
 * — тоже сбой (до 0027 у админа не было SELECT-политики, и файлы не удалялись вовсе).
 * Сбой пишется в лог с путями; true — удалены все файлы.
 */
export async function removeStorageFiles(
  supabase: Pick<SupabaseClient, "storage">,
  paths: string[],
  scope: string,
): Promise<boolean> {
  if (paths.length === 0) return true;
  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).remove(paths);
  if (error || !data || data.length < paths.length) {
    logError(error ?? "storage remove: файлы не удалены", { scope, paths, removed: data?.length ?? 0 });
    return false;
  }
  return true;
}
