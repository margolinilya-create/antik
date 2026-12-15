import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, List, Plus } from "lucide-react";
import { ADMIN_ITEMS_PAGE_SIZE, catalogCounts, getTaxonomyOptions, listAdminItems } from "@/lib/queries/admin";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { catalogStatuses, catalogTasks, parseCatalogFilters, editItemPath } from "@/lib/admin/catalog";
import { Pagination } from "@/components/ui/Pagination";
import { formatPrice, formatDating, formatItemCount } from "@/lib/format";
import { ItemStatusQuickSelect } from "@/components/admin/ItemStatusQuickSelect";
import { ItemFilters } from "@/components/admin/ItemFilters";
import { ItemThumbnail } from "@/components/admin/ItemThumbnail";
import type { Currency } from "@/types/database";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Предметы" };
export const dynamic = "force-dynamic";
const base = "/admin/items";

export default async function AdminItemsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await adminPageGuard())) return null;
  const sp = await searchParams;
  const filters = parseCatalogFilters(sp);
  const page = parsePage(sp.page);
  const [{ rows, total }, counts, options] = await Promise.all([
    listAdminItems({ ...filters, page }), catalogCounts(filters), getTaxonomyOptions("catalog"),
  ]);
  if (rows.length === 0 && page > 1) redirect(pageHref(base, filters, 1));
  const all = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const here = pageHref(base, filters, page);
  const filterLabels = [
    options.categories.find((v) => v.id === filters.category)?.name_ru,
    options.makers.find((v) => v.id === filters.maker)?.name_ru,
    filters.task && catalogTasks[filters.task],
    filters.q && `«${filters.q}»`,
  ].filter(Boolean);

  return (
    <div className="admin-catalog">
      <div className="admin-heading">
        <h1>Предметы <small>{all}</small></h1>
        <Link href="/admin/items/new" className="admin-primary"><Plus size={17} />Добавить предмет</Link>
      </div>
      <div className="admin-catalog-tabs">
        <nav className="admin-tabs" aria-label="Статус предметов">
          {[["", "Все"], ...catalogStatuses].map(([value, label]) => (
            <Link key={value} prefetch={false} aria-current={(filters.status ?? "") === value ? "page" : undefined}
              href={pageHref(base, { ...filters, status: value }, 1)}>
              {label}<span aria-hidden>{value ? counts[value] : all}</span>
            </Link>
          ))}
        </nav>
        <div className="admin-view">
          <Link aria-label="Сетка" aria-current={!filters.view ? "page" : undefined}
            href={pageHref(base, { ...filters, view: undefined }, page)}><LayoutGrid size={18} /></Link>
          <Link aria-label="Список" aria-current={filters.view ? "page" : undefined}
            href={pageHref(base, { ...filters, view: "list" }, page)}><List size={20} /></Link>
        </div>
      </div>
      <ItemFilters key={here} filters={filters} categories={options.categories} makers={options.makers} />
      {filterLabels.length > 0 && (
        <div className="admin-active-filters">
          <span>{filterLabels.join(" · ")} · Найдено {total}</span>
          <Link href={pageHref(base, { view: filters.view }, 1)}>Сбросить фильтры</Link>
        </div>
      )}
      <div data-items-table className="admin-item-results" data-view={filters.view ?? "grid"}>
        <table aria-label="Предметы галереи">
          <thead className="sr-only">
            <tr><th>Предмет</th><th>Статус</th><th>Цена</th><th>Действия</th></tr>
          </thead>
          <tbody>
            {rows.map((it) => {
              const url = editItemPath(it.id, here);
              return (
                <tr key={it.id} id={`item-${it.id}`}>
                  <td className="admin-item-name">
                    <Link href={url} prefetch={false}>
                      <ItemThumbnail file={it.image} sizes={filters.view ? "74px" : "(max-width: 700px) 46vw, 260px"} />
                      <span>
                        <strong title={it.title_ru}>{it.title_ru}</strong>
                        <small>{[it.makerName, formatDating(it)].filter(Boolean).join(" · ")}</small>
                      </span>
                    </Link>
                  </td>
                  <td className="admin-item-status" data-state={it.status}>
                    <ItemStatusQuickSelect id={it.id} slug={it.slug} updatedAt={it.updated_at}
                      title={it.title_ru} status={it.status} />
                  </td>
                  <td className="admin-item-price">
                    {it.price == null ? "По запросу" : formatPrice(it.price, it.currency as Currency)}
                  </td>
                  <td className="admin-item-edit">
                    <Link href={url} prefetch={false} title="Редактировать" aria-label="Редактировать">
                      <span>Редактировать</span>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <div className="admin-empty">
          <p>{filters.status || filterLabels.length ? "Нет предметов с такими фильтрами." : "Пока нет предметов."}</p>
          <Link href={base}>Все предметы</Link>
        </div>
      )}
      <div className="admin-paging">
        <span>{formatItemCount(total)}</span>
        <Pagination tone="admin" basePath={base} params={filters} page={page}
          totalPages={countPages(total, ADMIN_ITEMS_PAGE_SIZE)} />
      </div>
    </div>
  );
}
