import type { AdminInquiry } from "@/lib/queries/admin";
import { freshVisit } from "@/lib/attribution";

type Inquiry = Pick<AdminInquiry, "type" | "source" | "created_at" | "status" | "admin_note" | "attribution">;
export type QualificationState = "unverified" | "inactive" | "expired" | "prepared" | "sent" | "pending" | "ready";
type Receipt = "prepared" | "sent" | "pending";
const receiptLabels = { prepared: "CSV подготовлен", sent: "принято в обработку", pending: "проверить загрузку" };
const prefix = "[Метрика lead_cart_qualified · ";
const windowMs = 20 * 86400_000; // сутки оставляем на обработку в пределах 21 дня

export function receiptLine(status: Receipt, seconds: number) {
  return prefix + receiptLabels[status] + " · " + new Date(seconds * 1000).toISOString() + "]";
}

function marks(note: string | null) {
  return (note ?? "").split(/\r?\n/).map((line) => line.trim()).filter((line) => line.startsWith(prefix));
}

/** Редактирование обычной заметки не может создать, снять или заменить отметку. */
export function sameReceipts(previous: string | null, next: string): boolean {
  return JSON.stringify(marks(previous)) === JSON.stringify(marks(next));
}

export function preparedTime(note: string | null): number | undefined {
  const [line] = marks(note);
  if (!line) return;
  const seconds = Date.parse(line.split(" · ").at(-1)?.slice(0, -1) ?? "") / 1000;
  if (Number.isInteger(seconds) && line === receiptLine("prepared", seconds)) return seconds;
}

export function qualificationState(q: Inquiry, now: number): QualificationState {
  const recorded = marks(q.admin_note);
  if (recorded.length > 1) return "pending";
  if (recorded[0]?.startsWith(prefix + receiptLabels.sent)) return "sent";
  const issued = preparedTime(q.admin_note);
  if (recorded.length && !issued) return "pending";
  const at = Date.parse(q.attribution?.visit_at ?? "");
  const created = Date.parse(q.created_at);
  if (q.source !== "cart" || q.type !== "reserve" || !freshVisit(q.attribution?.visit_yclid, at, created)
      || !Number.isFinite(now) || now < created) return "unverified";
  if (q.status !== "in_progress" && q.status !== "won") return "inactive";
  if (now - at >= windowMs) return "expired";
  if (issued && (issued < Math.floor(created / 1000) || issued > now / 1000)) return "pending";
  return issued ? "prepared" : "ready";
}

export function qualificationCsv(yclid: string, seconds: number): string {
  if (!/^[1-9]\d{0,19}$/.test(yclid) || !/^\d{10}$/.test(String(seconds))) throw new Error("Некорректная конверсия");
  return `Yclid,Target,DateTime\r\n${yclid},lead_cart_qualified,${seconds}\r\n`;
}
