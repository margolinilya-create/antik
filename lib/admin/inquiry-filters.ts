import { isUuid } from "@/lib/admin/ids";
import { parseInquiryStatus, parseInquiryType } from "@/lib/admin/labels";
import { pageHref } from "@/lib/pagination";

function date(raw: unknown) {
  if (typeof raw !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(raw)) return;
  const day = new Date(raw);
  if (Number.isFinite(day.valueOf()) && day.toISOString().slice(0, 10) === raw) return raw;
}

/** Только открытые параметры. search — случайный идентификатор, не текст поиска. */
export function inquiryParams(input: Record<string, unknown>) {
  return {
    status: parseInquiryStatus(input.status),
    type: parseInquiryType(input.type),
    item: isUuid(input.item) ? input.item.toLowerCase() : undefined,
    search: isUuid(input.search) ? input.search.toLowerCase() : undefined,
    from: date(input.from),
    to: date(input.to),
  };
}
export type InboxParams = ReturnType<typeof inquiryParams>;

export function inboxHref(params: Partial<InboxParams>, page = 1, id?: string) {
  return pageHref("/admin/inquiries", { ...params, id }, page);
}

export function inquiryRange({ from, to }: Pick<InboxParams, "from" | "to">) {
  return {
    start: from && from + "T00:00:00+03:00",
    end: to && new Date(Date.parse(to + "T00:00:00+03:00") + 86_400_000).toISOString(),
  };
}
