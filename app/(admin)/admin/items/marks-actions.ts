"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/admin/ids";
import { FACTORY_TEMPLATE, MARK_TEMPLATE } from "@/lib/admin/reference";
import { isExpectedFailure } from "@/lib/admin/errors";
import { revalidateItem } from "@/lib/admin/revalidate";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin } from "@/lib/supabase/auth";
import { errorCode } from "@/lib/log-code";
import { logError } from "@/lib/logger";
import type { SetItemMarksArgs } from "@/types/database";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Марки предмета галереи (план 2): «Клеймо» в карточке предмета и «Предметы галереи с этой
// маркой» на странице марки. Набор пишет RPC set_item_marks (0039) одной транзакцией;
// флажок «фото клейма» показывает фото предмета на странице марки.

const ITEM_NOT_FOUND: ActionState = { error: "Предмет не найден — обновите страницу." };
const MARK_NOT_FOUND: ActionState = { error: "Марка не найдена — обновите страницу." };
const IMAGE_NOT_FOUND: ActionState = { error: "Фото не найдено — обновите страницу." };
const MAX_MARKS = 20;

function revalidateReference() {
  revalidatePath(MARK_TEMPLATE, "page");
  revalidatePath(FACTORY_TEMPLATE, "page");
}

async function admin(): Promise<boolean> {
  try {
    await ensureAdmin();
    return true;
  } catch {
    return false;
  }
}

export async function setItemMarks(
  itemId: string, markIds: readonly string[], expectedIds: readonly string[],
): Promise<ActionState & { currentIds?: string[] }> {
  if (!isUuid(itemId)) return ITEM_NOT_FOUND;
  if (!Array.isArray(markIds) || !markIds.every((m) => typeof m === "string" && isUuid(m))) return MARK_NOT_FOUND;
  if (!Array.isArray(expectedIds) || !expectedIds.every(isUuid)) {
    return { error: "Обновите карточку. Неизвестен исходный набор марок." };
  }
  const ids = [...new Set(markIds)];
  if (ids.length > MAX_MARKS) return { error: `Не больше ${MAX_MARKS} марок у предмета.` };
  if (!(await admin())) return { error: "Нет доступа" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_item_marks", {
    p_item_id: itemId,
    p_mark_ids: ids,
    p_expected_mark_ids: [...new Set(expectedIds)],
  } satisfies SetItemMarksArgs);
  if (error) {
    const code = errorCode(error);
    if (code === "IT001") {
      const current = await supabase.from("item_marks").select("mark_id").eq("item_id", itemId);
      if (current.error || !current.data) {
        logError("setItemMarks conflict read failed", { scope: "setItemMarks", code: errorCode(current.error) });
        return { error: "Марки изменились. Не удалось получить актуальный список. Повторите попытку." };
      }
      return {
        error: "Марки изменились. Сравните наборы перед сохранением.",
        currentIds: current.data.map((row) => row.mark_id),
      };
    }
    if (code === "P0002") return ITEM_NOT_FOUND;
    if (code === "23503") return MARK_NOT_FOUND;
    if (code === "42501") return { error: "Нет доступа" };
    if (!isExpectedFailure(code)) logError("setItemMarks failed", { scope: "setItemMarks", code });
    return { error: "Не удалось сохранить марки: сбой сервера. Попробуйте ещё раз." };
  }
  await revalidateItem(supabase, itemId);
  revalidateReference();
  return { ok: true };
}

export async function updateItemImageShowsMark(id: string, value: boolean): Promise<ActionState> {
  if (!isUuid(id)) return IMAGE_NOT_FOUND;
  if (!(await admin())) return { error: "Нет доступа" };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_images")
    .update({ shows_mark: value === true })
    .eq("id", id)
    .select("item_id");
  if (error) {
    const code = errorCode(error);
    if (!isExpectedFailure(code)) logError("updateItemImageShowsMark failed", { scope: "updateItemImageShowsMark", code });
    return { error: "Не удалось сохранить отметку «фото клейма»" };
  }
  const row = ((data as { item_id: string }[] | null) ?? [])[0];
  if (!row) return IMAGE_NOT_FOUND;
  await revalidateItem(supabase, row.item_id);
  revalidateReference();
  return { ok: true };
}
