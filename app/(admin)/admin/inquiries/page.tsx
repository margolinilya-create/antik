import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { INQUIRIES_PAGE_SIZE, listInquiries } from "@/lib/queries/admin";
import { adminPageGuard } from "@/lib/supabase/auth";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { InquiryFilters } from "@/components/admin/InquiryFilters";
import { parseInquiryStatus, parseInquiryType } from "@/lib/admin/labels";
import { InquiryCard } from "@/components/admin/InquiryCard";

export const metadata: Metadata = { title: "Заявки" };

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  const admin = await adminPageGuard();
  if (!admin) return null;
  const sp = await searchParams;
  const status = parseInquiryStatus(sp.status);
  const type = parseInquiryType(sp.type);
  const page = parsePage(sp.page);
  const { rows: inquiries, total, linkedItemsFailed } = await listInquiries({ status, type, page });
  if (inquiries.length === 0 && page > 1) redirect(pageHref("/admin/inquiries", { status, type }, 1));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Заявки <span className="ml-1 text-base font-normal text-stone-600">{total}</span>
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
          <InquiryCard key={q.id} q={q} linkedItemsFailed={linkedItemsFailed} />
        ))}
        {inquiries.length === 0 && (
          <p className="rounded-lg border border-dashed border-stone-300 bg-white px-4 py-10 text-center text-sm text-stone-600">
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
