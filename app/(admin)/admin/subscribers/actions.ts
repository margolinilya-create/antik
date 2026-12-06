"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ensureOwner } from "@/lib/supabase/auth";
import { isUuid } from "@/lib/admin/ids";
import { logError } from "@/lib/logger";
import type { ActionState } from "@/app/(admin)/admin/actions";

/**
 * Отзыв согласия на рассылку (152-ФЗ): строка удаляется целиком — email и есть ПДн.
 * Только владелец. В лог — только код ошибки, без адреса.
 */
export async function deleteSubscriber(id: string): Promise<ActionState> {
  try {
    await ensureOwner();
  } catch {
    return { error: "Удалять подписчиков может только владелец" };
  }
  if (!isUuid(id)) return { error: "Неверный идентификатор" };
  const supabase = await createClient();
  const { error, count } = await supabase.from("subscribers").delete({ count: "exact" }).eq("id", id);
  if (error) {
    logError("deleteSubscriber failed", { scope: "deleteSubscriber", code: error.code });
    return { error: "Не удалось удалить подписчика" };
  }
  // 0 строк: уже удалён или нет политики 0026 в БД (RLS молча отфильтровал).
  if (!count) return { error: "Подписчик не найден — возможно, уже удалён" };
  revalidatePath("/admin/subscribers");
  return { ok: true };
}
