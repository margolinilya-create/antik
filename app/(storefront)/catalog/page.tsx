import type { Metadata } from "next";
import Link from "next/link";
import { searchCatalog, type SearchFilters } from "@/lib/queries/items";
import { getMakerBySlug } from "@/lib/queries/makers";
import { ItemCard } from "@/components/catalog/ItemCard";
import { FacetSidebar } from "@/components/catalog/FacetSidebar";
import { CatalogFiltersBar } from "@/components/catalog/CatalogFiltersBar";
import { SortSelect } from "@/components/catalog/SortSelect";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildItemListJsonLd } from "@/lib/seo/jsonld";
import { formatItemCount } from "@/lib/format";
import { Pagination } from "@/components/ui/Pagination";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { CATALOG_PAGE_SIZE, catalogMetadata, isBlank, noindexCatalogMetadata, type CatalogSearchParams } from "@/lib/seo/catalog-meta";

type SearchParams = Promise<CatalogSearchParams>;

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * Фасет без лендинга из адреса: пустой (`?material=`) — как отсутствующий, иначе search_items ищет slug «»
 * и ничего не находит. Так же решает `catalogMetadata` (canonical `/catalog`).
 */
function facet(v: string | string[] | undefined): string | undefined {
  const s = str(v);
  return isBlank(s) ? undefined : s;
}

/** Фильтры каталога из адреса — одни и те же для generateMetadata и страницы (общий запрос). */
function catalogFilters(sp: CatalogSearchParams, page: number): SearchFilters {
  const q = str(sp.q);
  const requestedSort = str(sp.sort);
  let sort: SearchFilters["sort"] = "newest";
  if (requestedSort === "price_asc" || requestedSort === "price_desc") sort = requestedSort;
  else if (requestedSort === "relevance" && !isBlank(q)) sort = "relevance";
  return {
    q,
    category: str(sp.category),
    era: str(sp.era),
    maker: str(sp.maker),
    material: facet(sp.material),
    condition: facet(sp.condition),
    price_min: str(sp.price_min) ? Number(str(sp.price_min)) : undefined,
    price_max: str(sp.price_max) ? Number(str(sp.price_max)) : undefined,
    sort,
    limit: CATALOG_PAGE_SIZE,
    offset: (page - 1) * CATALOG_PAGE_SIZE,
  };
}

/** canonical и robots зависят от фильтров и числа найденных предметов (CLAUDE.md §8). */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const { total } = await searchCatalog(JSON.stringify(catalogFilters(sp, page)));
  const meta = catalogMetadata(sp, total);
  // search_items находит и справочные фабрики, но /maker для них отвечает 308 или 404.
  // Запрашиваем профиль только при наличии кандидата на canonical.
  if (typeof sp.maker === "string" && meta.alternates?.canonical) {
    const maker = await getMakerBySlug(sp.maker);
    if (!maker?.show_in_store) return noindexCatalogMetadata(page);
  }
  return meta;
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const page = parsePage(sp.page);

  const filters = catalogFilters(sp, page);
  let result = await searchCatalog(JSON.stringify(filters));
  const { total } = result;
  if ((filters.sort === "price_asc" || filters.sort === "price_desc") && result.facets.price?.min == null) {
    // При ценах по запросу сортировка по цене не имеет смысла. Меняем только порядок,
    // оставляя фильтры, страницу и смысл total для metadata прежними.
    filters.sort = "newest";
    result = await searchCatalog(JSON.stringify(filters));
  }
  const { items, facets } = result;
  const totalPages = countPages(total, CATALOG_PAGE_SIZE);
  // Адрес ?page= за последней страницей: 200 с noindex (generateMetadata) и ссылка на первую.
  const beyondLast = items.length === 0 && total > 0;

  // Flatten searchParams for the sidebar link builder.
  const flatParams: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) flatParams[k] = str(v);
  if (filters.sort !== str(sp.sort)) flatParams.sort = filters.sort === "newest" ? undefined : filters.sort;

  return (
    <div className="catalog-page catalog-index grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-8 lg:gap-y-8">
      {items.length > 0 && <JsonLd data={buildItemListJsonLd(items)} />}
      <div className="sr-only focus-within:not-sr-only focus-within:col-span-full">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Каталог", url: "/catalog" },
          ]}
        />
      </div>
      <div className="col-span-full flex flex-wrap items-center justify-between gap-x-5 gap-y-1 lg:col-end-2 lg:row-start-1 lg:w-max lg:items-baseline">
        <h1 className="font-display text-[clamp(2rem,4.2vw,3.75rem)] leading-tight">Каталог</h1>
        <span className="text-sm text-muted sm:text-base">{formatItemCount(total)}</span>
      </div>

      <CatalogFiltersBar facets={facets} params={flatParams} />

      <FacetSidebar facets={facets} params={flatParams} total={total} />

      <div id="catalog-results" role="region" aria-label="Результаты каталога" tabIndex={-1} className="col-span-full min-w-0 scroll-mt-24 lg:col-start-2">
        {items.length > 0 ? (
          <>
            {/* Карточки — h3: без h2 над сеткой уровень заголовков перескакивал бы. */}
            <h2 className="sr-only">Предметы</h2>
            <div className="flex items-center justify-end has-[select]:mb-5">
              <SortSelect current={filters.sort ?? "newest"} params={flatParams} hasPublicPrices={facets.price?.min != null} />
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10">
              {items.map((item, i) => (
                <ItemCard key={item.id} item={item} grid="catalog" eager={i < 4} />
              ))}
            </div>
            {totalPages > 1 && (
              <Pagination page={page} totalPages={totalPages} basePath="/catalog" params={flatParams} />
            )}
          </>
        ) : beyondLast ? (
          <div className="border border-dashed border-line bg-surface px-4 py-16 text-center">
            <p className="text-sm text-muted">На этой странице предметов нет — список короче.</p>
            <div className="mt-5 text-xs uppercase tracking-[0.16em]">
              <Link href={pageHref("/catalog", flatParams, 1)} className="link-underline pb-0.5 text-ink">
                На первую страницу
              </Link>
            </div>
          </div>
        ) : (
          <div className="border border-dashed border-line bg-surface px-4 py-16 text-center">
            <p className="text-sm text-muted">По вашему запросу ничего не найдено.</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs uppercase tracking-[0.16em]">
              <Link href="/catalog" className="link-underline pb-0.5 text-ink">
                Сбросить фильтры
              </Link>
              <Link href="/concierge" className="link-underline pb-0.5 text-accent">
                Не нашли нужное? Закажите подбор →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

