import Link from "next/link";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL, INQUIRY_TYPES, INQUIRY_TYPE_LABEL } from "@/lib/admin/labels";
import { pageHref } from "@/lib/pagination";
import type { InquiryStatus, InquiryType } from "@/types/database";

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 ${
    active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-600 hover:border-stone-400"
  }`;

/** Смена фильтра сбрасывает страницу на первую (pageHref не переносит page). */
export function InquiryFilters({ status, type }: { status?: InquiryStatus; type?: InquiryType }) {
  const href = (next: { status?: string; type?: string }) => pageHref("/admin/inquiries", { status, type, ...next }, 1);
  return (
    <div className="space-y-2 text-sm" data-inquiry-filters>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Статус">
        <Link href={href({ status: undefined })} className={chip(!status)}>Все статусы</Link>
        {INQUIRY_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s })} className={chip(status === s)} aria-current={status === s ? "page" : undefined}>
            {INQUIRY_STATUS_LABEL[s]}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Тип">
        <Link href={href({ type: undefined })} className={chip(!type)}>Все типы</Link>
        {INQUIRY_TYPES.map((t) => (
          <Link key={t} href={href({ type: t })} className={chip(type === t)} aria-current={type === t ? "page" : undefined}>
            {INQUIRY_TYPE_LABEL[t]}
          </Link>
        ))}
      </div>
    </div>
  );
}
