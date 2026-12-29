import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Download } from "lucide-react";
import { INQUIRIES_PAGE_SIZE, getInquiry, inquiryCounts, listInquiries } from "@/lib/queries/admin";
import { bestEffort } from "@/lib/queries/result";
import { adminPageGuard } from "@/lib/supabase/auth";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { InquiryFilters } from "@/components/admin/InquiryFilters";
import { INQUIRY_STATUS_LABEL, INQUIRY_TYPE_LABEL } from "@/lib/admin/labels";
import { InquiryCard } from "@/components/admin/InquiryCard";
import { metricaToken } from "@/lib/admin/metrica-store";
import { inboxHref, inquiryParams } from "@/lib/admin/inquiry-filters";
import { inquiryQuery } from "@/lib/admin/inquiry-search";
import { formatDateMsk, formatDateTimeMsk } from "@/lib/format";
import { isUuid } from "@/lib/admin/ids";
import type { InquiryStatus, InquiryType } from "@/types/database";
import "./inbox.css";

export const metadata: Metadata = { title: "Заявки" };
export const dynamic = "force-dynamic";

const clock = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit" });
const shortDate = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", day: "numeric", month: "short" });

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await adminPageGuard();
  if (!admin) return null;
  const sp = await searchParams;
  const params = inquiryParams(sp);
  const page = parsePage(sp.page);
  const id = isUuid(sp.id) ? sp.id.toLowerCase() : undefined;
  const listHref = inboxHref(params, page);
  if (sp.id && !id) redirect(listHref);
  const filters = await inquiryQuery(admin.id, params);
  if (!filters) return (
    <div className="admin-heading">
      <h1>Поиск устарел</h1>
      <Link href={inboxHref({ ...params, search: undefined })}>Вернуться к заявкам</Link>
    </div>
  );
  const [{ rows, total, linkedItemsFailed }, counts] = await Promise.all([
    listInquiries({ ...filters, page }, id ?? "first"),
    bestEffort(() => inquiryCounts(filters), null),
  ]);
  if (!rows.length && page > 1) redirect(inboxHref(params, 1, id));
  const selected = id ? rows.find((q) => q.id === id) : rows[0];
  const outside = id && !selected ? await getInquiry(id) : null;
  const inquiry = selected ?? outside?.inquiry;
  const owner = admin.role === "owner";
  const metricaAuto = owner && inquiry?.source === "cart" && inquiry.type === "reserve" && Boolean(await metricaToken());
  const failed = outside?.failed ?? linkedItemsFailed;
  const now = new Date();
  const today = formatDateMsk(now);
  const yesterday = formatDateMsk(new Date(now.getTime() - 86_400_000));

  return (
    <div className="iq-inbox" data-open={Boolean(id)}>
      <div className="admin-heading">
        <h1>Заявки <span>{total}</span></h1>
        {owner && (
          <a className="iq-export" href={pageHref("/admin/inquiries/export", params, 1)} download aria-label="Скачать CSV" title="Скачать CSV">
            <Download size={17} /><span>Скачать CSV</span>
          </a>
        )}
      </div>
      {(failed || !counts) && (
        <div className="iq-error">
          {failed && <p role="alert">Не удалось загрузить предметы заявок: резерв временно недоступен. Обновите страницу.</p>}
          {!counts && <p>Не удалось загрузить счётчики.</p>}
          <a href={inboxHref(params, page, id)}>Повторить</a>
        </div>
      )}
      <InquiryFilters params={params} listHref={listHref} counts={counts} selected={id}
        query={"query" in filters ? filters.query : undefined}>
        {rows.map((q) => {
          const day = formatDateMsk(q.created_at);
          const preview = q.item?.title_ru ?? q.items_snapshot?.[0]?.title ?? q.message_ru;
          return (
            <Link key={q.id} data-row={q.id} href={inboxHref(params, page, q.id)}
              prefetch={false} scroll={false} aria-current={q.id === inquiry?.id ? "page" : undefined}>
              <strong>{q.customer_name}</strong>
              <time dateTime={q.created_at} title={formatDateTimeMsk(q.created_at) + " МСК"}>
                {day === today ? clock.format(new Date(q.created_at)) : day === yesterday ? "Вчера" : shortDate.format(new Date(q.created_at))}
              </time>
              <span>{q.inquiry_no && <span className="inquiry-number">№ {q.inquiry_no} · </span>}{INQUIRY_TYPE_LABEL[q.type as InquiryType]}</span>
              <span className="iq-dot" data-status={q.status} title={INQUIRY_STATUS_LABEL[q.status as InquiryStatus]}>
                <span className="sr-only">{INQUIRY_STATUS_LABEL[q.status as InquiryStatus]}</span>
              </span>
              {preview && <small>{preview}</small>}
            </Link>
          );
        })}
        {!rows.length && <p className="iq-empty">{Object.values(params).some(Boolean) ? "Нет заявок с такими фильтрами." : "Заявок пока нет."}</p>}
        <Pagination tone="admin" basePath="/admin/inquiries" params={params} page={page} totalPages={countPages(total, INQUIRIES_PAGE_SIZE)} />
      </InquiryFilters>
      {inquiry && <InquiryCard key={inquiry.id} q={inquiry} owner={owner} metricaAuto={metricaAuto} linkedItemsFailed={failed} listHref={listHref}
        selfHref={inboxHref(params, page, inquiry.id)} />}
      {id && !inquiry && <div className="iq-empty">Заявка не найдена. <Link href={listHref} className="underline">Назад к заявкам</Link></div>}
    </div>
  );
}
