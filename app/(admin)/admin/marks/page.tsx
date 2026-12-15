import { AdminRecordTable } from "@/components/admin/AdminRecordTable";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listAdminMarks, listFactoryOptions, MARKS_PAGE_SIZE } from "@/lib/queries/admin-reference";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { COUNTRIES } from "@/lib/reference/countries";
import { CONFIDENCE, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { formatYears } from "@/lib/reference/years";
import { IndexStatus } from "@/components/admin/reference/IndexStatus";
import { formatDateMsk } from "@/lib/format";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Марки и клейма" };

const sel = "rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm";

export default async function AdminMarksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await adminPageGuard())) return null;
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" && sp[k] !== "" ? (sp[k] as string) : undefined);
  const filters = { q: s("q"), maker: s("maker"), country: s("country"), status: s("status"), confidence: s("confidence"), photo: s("photo") };
  const page = parsePage(sp.page);
  const [{ rows, total }, factories] = await Promise.all([listAdminMarks({ ...filters, page }), listFactoryOptions()]);
  if (rows.length === 0 && page > 1) redirect(pageHref("/admin/marks", filters, 1));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Марки <span className="ml-1 text-sm font-normal text-stone-600">{total}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/admin/marks?status=review" className="text-stone-600 hover:text-stone-900">
            На проверке
          </Link>
          <Link href="/admin/marks/new" className="rounded-md bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700">
            + Новая марка
          </Link>
        </div>
      </div>

      <form method="get" role="search" aria-label="Фильтр марок" className="admin-mark-filters">
        <label className="text-xs text-stone-600">
          Поиск
          <input name="q" defaultValue={filters.q ?? ""} placeholder="название, надпись" className={`${sel} block`} />
        </label>
        <label className="text-xs text-stone-600">
          Фабрика
          <select name="maker" defaultValue={filters.maker ?? ""} className={`${sel} block`}>
            <option value="">все</option>
            {factories.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name_ru}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-600">
          Страна
          <select name="country" defaultValue={filters.country ?? ""} className={`${sel} block`}>
            <option value="">все</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name_ru}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-600">
          Статус
          <select name="status" defaultValue={filters.status ?? ""} className={`${sel} block`}>
            <option value="">все</option>
            {Object.entries(REFERENCE_STATUSES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-600">
          Достоверность
          <select name="confidence" defaultValue={filters.confidence ?? ""} className={`${sel} block`}>
            <option value="">любая</option>
            {Object.entries(CONFIDENCE).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-600">
          Иллюстрация
          <select name="photo" defaultValue={filters.photo ?? ""} className={`${sel} block`}>
            <option value="">все</option>
            <option value="missing">Без отдельного фото</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-md border border-stone-300 bg-white px-4 py-1.5 text-sm hover:bg-stone-50">
            Показать
          </button>
          {Object.values(filters).some(Boolean) && (
            <Link href="/admin/marks" className="py-2 text-sm underline underline-offset-2">Сбросить</Link>
          )}
        </div>
      </form>

      <AdminRecordTable
        label="Марки"
        rows={rows}
        rowAttributes={(m) => ({ "data-mark-row": m.slug })}
        empty="Марок не найдено."
        columns={[
          {
            title: "Марка",
            render: (m) => (
              <>
                <Link href={`/admin/marks/${m.id}/edit`}>{m.name_ru}</Link>
                <small>/{m.slug}</small>
              </>
            ),
          },
          { title: "Фабрика", render: (m) => m.maker?.name_ru ?? "—" },
          {
            title: "Годы",
            render: (m) => formatYears(m.year_from, m.year_to, { approximate: m.is_approximate }),
          },
          { title: "Статус", render: (m) => REFERENCE_STATUSES[m.status] },
          { title: "Достоверность", render: (m) => CONFIDENCE[m.confidence].label },
          {
            title: "Индексация",
            render: (m) => <IndexStatus textLength={m.description_length} sourceCount={m.source_count} />,
          },
          { title: "Изменена", render: (m) => formatDateMsk(m.updated_at) },
        ]}
      />
      <Pagination tone="admin" basePath="/admin/marks" params={filters} page={page} totalPages={countPages(total, MARKS_PAGE_SIZE)} />
    </div>
  );
}
