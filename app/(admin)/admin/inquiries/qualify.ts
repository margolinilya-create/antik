"use server";

import { revalidatePath } from "next/cache";
import { ensureOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { getInquiry } from "@/lib/queries/admin";
import { isUuid } from "@/lib/admin/ids";
import { preparedTime, qualificationCsv, qualificationState, receiptLine } from "@/lib/admin/qualified-lead";
import { metricaToken } from "@/lib/admin/metrica-store";
import { checkMetricaHistory, uploadQualification } from "@/lib/admin/metrica-upload";

type Result = { error?: string; csv?: string; sent?: boolean };
const refresh = { error: "Обновите заявку и проверьте её статус и отметку Метрики." };
const uncertain = { error: "Сверьте загрузку в Метрике. Во избежание дубля повторная отправка заблокирована." };

export async function qualifyInquiry(id: string, version: string, mode: "csv" | "send"): Promise<Result> {
  try {
    await ensureOwner();
  } catch {
    return { error: "Доступно только владельцу" };
  }
  if (!isUuid(id) || typeof version !== "string" || (mode !== "csv" && mode !== "send")) return refresh;
  let locked = false;
  try {
    const q = (await getInquiry(id))?.inquiry;
    if (!q || q.updated_at !== version || !q.attribution?.visit_yclid) return refresh;
    const now = Date.now();
    const status = qualificationState(q, now);
    if (status === "prepared" && mode === "csv") {
      const at = preparedTime(q.admin_note);
      return at ? { csv: qualificationCsv(q.attribution.visit_yclid, at) } : refresh;
    }
    const send = mode === "send";
    if (status !== "ready" || send !== Boolean(await metricaToken())) return refresh;
    const seconds = Math.floor(now / 1000);
    const csv = qualificationCsv(q.attribution.visit_yclid, seconds);
    const db = await createClient();
    const note = (q.admin_note ? q.admin_note + "\n" : "") + receiptLine(send ? "pending" : "prepared", seconds);
    // Compare-and-swap до сетевого вызова. Из параллельных вкладок только одна получит true.
    const claim = await db.rpc("edit_inquiry", { p_id: id, p_expected_updated_at: version, p_note: note });
    if (claim.error || claim.data !== true) return refresh;
    locked = true;
    if (!send) return { csv };
    if (!await uploadQualification(csv, id)) return uncertain;
    const after = (await getInquiry(id))?.inquiry;
    if (!after || after.admin_note !== note) return uncertain;
    const final = await db.rpc("edit_inquiry", {
      p_id: id, p_expected_updated_at: after.updated_at,
      p_note: note.replace(receiptLine("pending", seconds), receiptLine("sent", seconds)),
    });
    return final.error || final.data !== true ? uncertain : { sent: true };
  } catch {
    return locked ? uncertain : refresh;
  } finally {
    if (locked) revalidatePath("/admin/inquiries");
  }
}

/** Отдельное действие только для владельца, без заявки и без записи в базу. */
export async function checkQualificationAccess(): Promise<string> {
  try {
    await ensureOwner();
  } catch {
    return "Доступно только владельцу";
  }
  return checkMetricaHistory();
}
