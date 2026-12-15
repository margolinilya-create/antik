import Link from "next/link";
import { redirect } from "next/navigation";
import { listAdminMarks, listFactoryOptions, MARKS_PAGE_SIZE } from "@/lib/queries/admin-reference";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { COUNTRIES } from "@/lib/reference/countries";
import { CONFIDENCE, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { formatYears } from "@/lib/reference/years";
import { indexReasons } from "@/lib/admin/reference";
import { formatDateMsk } from "@/lib/format";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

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
        <div className="flex items-center gap-3 text-sm">
          <Link href="/admin/marks?status=review" className="text-stone-600 hover:text-stone-900">
            На проверке →
          </Link>
          <Link href="/admin/marks/new" className="rounded-md bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700">
            + Новая марка
          </Link>
        </div>
      </div>

      <form method="get" role="search" aria-label="Фильтр марок" className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-stone-600">
          Поиск
          <input name="q" defaultValue={filters.q ?? ""} placeholder="название, надпись" className={`${sel} block w-56`} />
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
        <button type="submit" className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm hover:bg-stone-50">
          Показать
        </button>
      </form>

      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-left text-stone-600">
            <tr>
              <th className="px-4 py-2 font-medium">Марка</th>
              <th className="px-4 py-2 font-medium">Фабрика</th>
              <th className="px-4 py-2 font-medium">Годы</th>
              <th className="px-4 py-2 font-medium">Статус</th>
              <th className="px-4 py-2 font-medium">Достоверность</th>
              <th className="px-4 py-2 font-medium">Поиск</th>
              <th className="px-4 py-2 font-medium">Изменена</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((m) => {
              const reasons = indexReasons({ textLength: m.description_length, sourceCount: m.source_count });
              return (
                <tr key={m.id} data-mark-row={m.slug} className="hover:bg-stone-50">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/marks/${m.id}/edit`} className="font-medium hover:underline">
                      {m.name_ru}
                    </Link>
                    <span className="ml-2 text-xs text-stone-600">/{m.slug}</span>
                  </td>
                  <td className="px-4 py-2.5 text-stone-600">{m.maker?.name_ru ?? "—"}</td>
                  <td className="px-4 py-2.5 text-stone-600">
                    {formatYears(m.year_from, m.year_to, { approximate: m.is_approximate })}
                  </td>
                  <td className="px-4 py-2.5 text-stone-600">{REFERENCE_STATUSES[m.status]}</td>
                  <td className="px-4 py-2.5 text-stone-600">{CONFIDENCE[m.confidence].label}</td>
                  <td className="px-4 py-2.5 text-stone-600">
                    {reasons.length === 0 ? "индексируется" : <span title={reasons.join("; ")}>закрыта ({reasons.length})</span>}
                  </td>
                  <td className="px-4 py-2.5 text-stone-600">{formatDateMsk(m.updated_at)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-stone-600">
                  Марок не найдено.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination tone="admin" basePath="/admin/marks" params={filters} page={page} totalPages={countPages(total, MARKS_PAGE_SIZE)} />
    </div>
  );
}
