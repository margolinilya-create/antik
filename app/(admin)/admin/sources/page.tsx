import { redirect } from "next/navigation";
import { listAdminSources, SOURCES_PAGE_SIZE } from "@/lib/queries/admin-reference";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { SOURCE_KINDS, SOURCE_RELIABILITY } from "@/lib/reference/vocab";
import { SourceEditor } from "@/components/admin/reference/SourceEditor";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Источники" };

export default async function AdminSourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await adminPageGuard())) return null;
  const sp = await searchParams;
  const q = typeof sp.q === "string" && sp.q.trim() !== "" ? sp.q : undefined;
  const filters = { q };
  const page = parsePage(sp.page);
  const { rows, total } = await listAdminSources({ page, q });
  if (rows.length === 0 && page > 1) redirect(pageHref("/admin/sources", filters, 1));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">
        Источники <span className="ml-1 text-sm font-normal text-stone-600">{total}</span>
      </h1>
      <p className="text-sm text-stone-600">
        На книги, музейные каталоги и статьи ссылаются записи о марках, фабриках, надписях и терминах словаря. Источник, на который есть ссылки,
        удалить нельзя — сначала уберите его из записей.
      </p>

      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-stone-700">Новый источник</h2>
        <SourceEditor />
      </section>

      <form method="get" role="search" aria-label="Поиск источников" className="flex items-end gap-2">
        <label className="text-xs text-stone-600">
          Поиск
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder="название, автор"
            className="block w-64 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm"
          />
        </label>
        <button type="submit" className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm hover:bg-stone-50">
          Показать
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-stone-200 bg-white px-4 py-10 text-center text-sm text-stone-600">
          Источников не найдено.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((s) => (
            <li key={s.id} data-source-row={s.title} className="rounded-lg border border-stone-200 bg-white">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-medium">{s.title}</span>
                  <span className="text-stone-600">
                    {[s.author, s.year, SOURCE_KINDS[s.kind], SOURCE_RELIABILITY[s.reliability]].filter(Boolean).join(" · ")}
                  </span>
                  <span className="ml-auto text-xs text-stone-600">ссылок: {s.uses}</span>
                </summary>
                <div className="border-t border-stone-100 p-4">
                  <SourceEditor key={JSON.stringify(s)} source={s} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <Pagination tone="admin" basePath="/admin/sources" params={filters} page={page} totalPages={countPages(total, SOURCES_PAGE_SIZE)} />
    </div>
  );
}
