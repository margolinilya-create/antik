"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin } from "@/lib/supabase/auth";
import { revalidateItems } from "@/lib/admin/revalidate";
import { isExpectedFailure, reservationErrorMessage } from "@/lib/admin/errors";
import { isUuid } from "@/lib/admin/ids";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { ActionState } from "@/app/(admin)/admin/actions";

type ReservationRpc = "reserve_from_inquiry" | "mark_inquiry_sold" | "release_inquiry_reservation";
type ReservationAction = "reserveFromInquiry" | "markInquirySold" | "releaseInquiryReservation";

async function run(fn: ReservationRpc, scope: ReservationAction, inquiryId: string): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(inquiryId)) return { error: "Заявка не найдена" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, { p_inquiry_id: inquiryId });
  if (error) {
    // RQ001–RQ004, P0002, 42501 — ответ владельцу, не сбой; прочее — в журнал (только scope и код).
    if (!isExpectedFailure(errorCode(error))) logError("reservation action failed", { scope, code: errorCode(error) });
    return { error: reservationErrorMessage(error.code, (error as { details?: string | null }).details) };
  }
  // Карточки, каталог, лендинги и IndexNow — для всех затронутых предметов разом.
  await revalidateItems(supabase, ((data as string[] | null) ?? []).filter(isUuid));
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/items");
  return { ok: true };
}

/** Все предметы заявки — в резерв; заявка «Новая» → «В работе». */
export async function reserveFromInquiry(inquiryId: string): Promise<ActionState> {
  return run("reserve_from_inquiry", "reserveFromInquiry", inquiryId);
}

/** Предметы резерва этой заявки — «Продано» (дату ставит БД), заявка — «Сделка». */
export async function markInquirySold(inquiryId: string): Promise<ActionState> {
  return run("mark_inquiry_sold", "markInquirySold", inquiryId);
}

/** Предметы снова «в наличии»; статус заявки не меняется. */
export async function releaseInquiryReservation(inquiryId: string): Promise<ActionState> {
  return run("release_inquiry_reservation", "releaseInquiryReservation", inquiryId);
}
