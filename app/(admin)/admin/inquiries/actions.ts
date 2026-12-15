"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin } from "@/lib/supabase/auth";
import { revalidateItems } from "@/lib/admin/revalidate";
import { isExpectedFailure, reservationErrorMessage } from "@/lib/admin/errors";
import { isUuid } from "@/lib/admin/ids";
import { inboxHref, inquiryParams } from "@/lib/admin/inquiry-filters";
import { saveInquirySearch } from "@/lib/admin/inquiry-search";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { ChangeInquiryReservationArgs, CancelInquirySaleArgs } from "@/types/database";
import type { ActionState } from "@/app/(admin)/admin/actions";

export async function searchInquiries(form: FormData) {
  const admin = await ensureAdmin();
  const params = inquiryParams(Object.fromEntries(form));
  params.search = await saveInquirySearch(admin.id, String(form.get("query") ?? ""));
  redirect(inboxHref(params));
}

const scopes = {
  reserve: "reserveFromInquiry",
  sold: "markInquirySold",
  released: "releaseInquiryReservation",
  cancel: "cancelInquirySale",
};

async function run(action: keyof typeof scopes, inquiryId: string, version: string, items: string[]): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(inquiryId)) return { error: "Заявка не найдена" };
  if (typeof version !== "string" || !Number.isFinite(Date.parse(version))) return { error: "Обновите заявку." };
  if (!Array.isArray(items) || !items.length || !items.every(isUuid) || new Set(items).size !== items.length) {
    return { error: "Проверьте состав заявки." };
  }
  const supabase = await createClient();
  const args = { p_inquiry_id: inquiryId, p_expected_updated_at: version, p_expected_item_ids: items };
  const { data, error } = action === "cancel"
    ? await supabase.rpc("cancel_inquiry_sale", args satisfies CancelInquirySaleArgs)
    : await supabase.rpc("change_inquiry_reservation", { ...args, p_action: action } satisfies ChangeInquiryReservationArgs);
  if (error) {
    if (!isExpectedFailure(errorCode(error))) {
      logError("reservation action failed", { scope: scopes[action], code: errorCode(error) });
    }
    return { error: reservationErrorMessage(error.code, error.details) };
  }
  await revalidateItems(supabase, ((data as string[] | null) ?? []).filter(isUuid));
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/items");
  revalidatePath("/admin");
  return { ok: true };
}

export async function reserveFromInquiry(id: string, version: string, items: string[]) {
  return run("reserve", id, version, items);
}

export async function markInquirySold(id: string, version: string, items: string[]) {
  return run("sold", id, version, items);
}

export async function releaseInquiryReservation(id: string, version: string, items: string[]) {
  return run("released", id, version, items);
}

export async function cancelInquirySale(id: string, version: string, items: string[]) {
  return run("cancel", id, version, items);
}
