import { formatDateTimeMsk } from "@/lib/format";
import Link from "next/link";
import { redirect } from "next/navigation";
import { describeAttribution } from "@/lib/attribution";
import { INQUIRIES_PAGE_SIZE, listInquiries, type AdminInquiry } from "@/lib/queries/admin";
import { getAdminUser } from "@/lib/supabase/auth";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { InquiryFilters } from "@/components/admin/InquiryFilters";
import { InquiryStatusSelect } from "@/components/admin/InquiryStatusSelect";
import { INQUIRY_TYPE_LABEL, parseInquiryStatus, parseInquiryType } from "@/lib/admin/labels";
import type { InquiryType } from "@/types/database";
import { InquiryNote } from "@/components/admin/InquiryNote";
import { InquiryReservation } from "@/components/admin/InquiryReservation";

export const dynamic = "force-dynamic";

/** Заявка ссылается на предметы каталога (предмет или снимок корзины) — у неё есть блок резерва. */
const referencesItems = (q: AdminInquiry) => Boolean(q.item_id) || (q.items_snapshot?.length ?? 0) > 0;

const rub = (n: number | null | undefined) =>
  n != null ? `${n.toLocaleString("ru-RU")} ₽` : "—";

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const status = parseInquiryStatus(sp.status);
  const type = parseInquiryType(sp.type);
  const page = parsePage(sp.page);
  const [{ rows: inquiries, total, linkedItemsFailed }, admin] = await Promise.all([
    listInquiries({ status, type, page }),
    getAdminUser(),
  ]);
  if (inquiries.length === 0 && page > 1) redirect(pageHref("/admin/inquiries", { status, type }, 1));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Заявки <span className="ml-1 text-base font-normal text-stone-400">{total}</span>
        </h1>
        {admin?.role === "owner" && (
          <a
            href={pageHref("/admin/inquiries/export", { status, type }, 1)}
            download
            className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 hover:border-stone-400"
          >
            Выгрузить CSV
          </a>
        )}
      </div>

      <InquiryFilters status={status} type={type} />

      {linkedItemsFailed && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Не удалось загрузить предметы заявок: резерв временно недоступен. Обновите страницу.
        </p>
      )}

      <div className="space-y-3">
        {inquiries.map((q) => (
          <div
            key={q.id}
            data-inquiry={q.id}
            className="rounded-lg border border-stone-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {q.customer_name}{" "}
                  <span className="ml-1 rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-500">
                    {INQUIRY_TYPE_LABEL[q.type as InquiryType] ?? q.type}
                  </span>
                  {q.source && (
                    <span className="ml-1 text-xs text-stone-400">· {q.source}</span>
                  )}
                </p>
                <p className="mt-1 text-sm text-stone-600">
                  {[q.phone, q.email, q.telegram].filter(Boolean).join(" · ") || "—"}
                </p>
                {describeAttribution(q.attribution) && (
                  <p className="mt-1 text-xs text-stone-500">
                    Источник: {describeAttribution(q.attribution)}
                  </p>
                )}

                {/* Offer amount for price offers */}
                {q.type === "offer" && (
                  <p className="mt-2 text-sm font-medium text-stone-800">
                    Предложение: {rub(q.offer_amount)}
                  </p>
                )}

                {/* Single item this lead is about */}
                {q.item && (
                  <p className="mt-2 text-sm">
                    Предмет:{" "}
                    <Link
                      href={`/item/${q.item.slug}`}
                      target="_blank"
                      className="text-stone-900 underline underline-offset-2 hover:text-stone-600"
                    >
                      {q.item.title_ru}
                    </Link>
                  </p>
                )}

                {/* Cart snapshot for multi-item leads */}
                {q.items_snapshot && q.items_snapshot.length > 0 && (
                  <div className="mt-2 text-sm text-stone-700">
                    <p className="text-xs uppercase tracking-wide text-stone-400">
                      Подборка ({q.items_snapshot.length}) · ориентир {rub(q.total_estimate)}
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {q.items_snapshot.map((it, i) => (
                        <li key={i}>
                          <Link
                            href={`/item/${it.slug}`}
                            target="_blank"
                            className="hover:underline"
                          >
                            {it.title}
                          </Link>{" "}
                          — {rub(it.price)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {q.message_ru && (
                  <p className="mt-2 max-w-2xl whitespace-pre-line text-sm text-stone-700">
                    {q.message_ru}
                  </p>
                )}
                <p className="mt-2 text-xs text-stone-400">
                  {formatDateTimeMsk(q.created_at)}
                </p>
              </div>
              <InquiryStatusSelect key={q.status} id={q.id} status={q.status} />
            </div>

            {linkedItemsFailed
              ? referencesItems(q) && <InquiryReservation inquiryId={q.id} items={[]} failed />
              : q.linked_items.length > 0 && <InquiryReservation inquiryId={q.id} items={q.linked_items} />}

            <InquiryNote id={q.id} note={q.admin_note} />
          </div>
        ))}
        {inquiries.length === 0 && (
          <p className="rounded-lg border border-dashed border-stone-300 bg-white px-4 py-10 text-center text-sm text-stone-500">
            {status || type ? "Нет заявок с такими фильтрами." : "Заявок пока нет."}
          </p>
        )}
      </div>

      <Pagination
        tone="admin"
        basePath="/admin/inquiries"
        params={{ status, type }}
        page={page}
        totalPages={countPages(total, INQUIRIES_PAGE_SIZE)}
      />
    </div>
  );
}
