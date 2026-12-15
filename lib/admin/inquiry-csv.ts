import "server-only";
import { describeAttribution } from "@/lib/attribution";
import { csvDate, toCsv, type CsvCell } from "@/lib/csv";
import { INQUIRY_STATUS_LABEL, INQUIRY_TYPE_LABEL } from "@/lib/admin/labels";
import type { AdminInquiry } from "@/lib/queries/admin";
import type { InquiryStatus, InquiryType } from "@/types/database";

const HEADER = [
  "Дата", "Тип", "Статус", "Имя", "Телефон", "Email", "Telegram", "Предметы", "Сообщение",
  "Предложение покупателя, ₽", "Источник визита", "Форма", "Заметка", "Номер заявки",
];

/**
 * Заявки → CSV для владельца. Цен предметов и ориентира корзины здесь нет (CLAUDE.md §2.4,
 * «по запросу»): только сумма, которую предложил сам покупатель.
 */
export function inquiriesCsv(rows: AdminInquiry[]): string {
  return toCsv(
    HEADER,
    rows.map((q): CsvCell[] => [
      csvDate(q.created_at),
      INQUIRY_TYPE_LABEL[q.type as InquiryType] ?? q.type,
      INQUIRY_STATUS_LABEL[q.status as InquiryStatus] ?? q.status,
      q.customer_name,
      q.phone,
      q.email,
      q.telegram,
      [q.item?.title_ru, ...(q.items_snapshot ?? []).map((i) => i.title)].filter(Boolean).join(", "),
      q.message_ru,
      q.offer_amount,
      describeAttribution(q.attribution),
      q.source,
      q.admin_note,
      q.inquiry_no ?? null,
    ]),
  );
}
