"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureAdmin, ensureOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { listInterests } from "@/lib/queries/interests";
import { listAdminItems } from "@/lib/queries/admin";
import { isUuid } from "@/lib/admin/ids";
import {
  interestInput, versionedInterest, type InterestInput, type InterestVersion,
} from "@/lib/validation/interests";
import type { InterestView } from "@/lib/admin/interests";

const denied = "Нет доступа. Проверьте, что вы вошли в админку.";
const conflict = "Запись уже изменилась или удалена. Скопируйте нужный текст и обновите список.";
const unavailable = "Не удалось получить ответ. Обновите список перед повтором.";

export async function searchInterestItems(query: string) {
  await ensureAdmin();
  if (typeof query !== "string" || query.length > 120) return [];
  const { rows } = await listAdminItems({ q: query.trim(), limit: 12 });
  return rows.map(({ id, title_ru, status, slug, image }) => ({ id, title_ru, status, slug, image }));
}

export async function searchInterests(filters: { view: InterestView; term: string; page: number; item?: string }) {
  await ensureAdmin();
  return listInterests(z.object({
    view: z.enum(["active", "due", "closed"]),
    term: z.string().trim().max(160),
    page: z.number().int().min(1).max(100000),
    item: z.string().refine(isUuid).optional(),
  }).parse(filters));
}

function invalidate() {
  revalidatePath("/admin/interests");
  revalidatePath("/admin");
}

export async function saveInterest(input: InterestInput, previous?: InterestVersion): Promise<{ error?: string }> {
  try { await ensureAdmin(); } catch { return { error: denied }; }
  const parsed = interestInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Проверьте поля." };
  if (previous !== undefined && !versionedInterest.safeParse(previous).success) return { error: conflict };
  const { item_id, inquiry_id, ...values } = parsed.data;
  try {
    const db = await createClient();
    const mutation = previous
      ? db.from("item_interests").update(values).eq("id", previous.id)
          .eq("item_id", item_id).eq("updated_at", previous.updated_at)
      : db.from("item_interests").insert({ ...values, item_id, inquiry_id });
    const { data, error } = await mutation.select("id").maybeSingle();
    if (error?.code === "23505") return { error: "Этот контакт уже есть у предмета. Проверьте активные и закрытые записи." };
    if (error?.code === "23503") return { error: "Предмет или заявка больше недоступны." };
    if (error) return { error: "Не удалось сохранить интерес. Проверьте поля и доступ." };
    if (!data) return { error: conflict };
  } catch { return { error: unavailable }; }
  invalidate();
  return {};
}

export async function deleteInterest(previous: InterestVersion): Promise<{ error?: string }> {
  try { await ensureOwner(); } catch { return { error: denied }; }
  if (!versionedInterest.safeParse(previous).success) return { error: conflict };
  try {
    const db = await createClient();
    const { data, error } = await db.from("item_interests").delete()
      .eq("id", previous.id).eq("updated_at", previous.updated_at).select("id").maybeSingle();
    if (error) return { error: "Не удалось удалить запись." };
    if (!data) return { error: conflict };
  } catch { return { error: unavailable }; }
  invalidate();
  return {};
}
