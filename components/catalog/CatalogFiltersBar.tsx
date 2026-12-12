import Link from "next/link";
import { Search, X } from "lucide-react";
import { activeCatalogKeys, toggleCatalogFilter, type CatalogFilterKey } from "@/lib/catalog-filters";
import type { Facets } from "@/types/database";

type Params = Record<string, string | undefined>;
const LABELS: Record<CatalogFilterKey, string> = {
  category: "Категория", era: "Эпоха", maker: "Мастер", material: "Материал",
  condition: "Состояние", q: "Поиск", price_min: "Цена от", price_max: "Цена до",
};

export function CatalogFiltersBar({ facets, params }: { facets: Facets; params: Params }) {
  const keys = activeCatalogKeys(params);
  const groups = { category: facets.categories, era: facets.eras, maker: facets.makers, material: facets.materials };
  const filterLabel = (key: CatalogFilterKey) => {
    const value = params[key];
    if (key === "category" || key === "era" || key === "maker" || key === "material") {
      return groups[key].find((f) => f.slug === value)?.name ?? LABELS[key];
    }
    return `${LABELS[key]}: ${value}`;
  };

  return (
    <div className="space-y-3">
      <form action="/catalog" method="get" role="search" aria-label="Поиск по каталогу" className="flex items-stretch border border-line bg-surface">
        {keys.filter((key) => key !== "q").map((key) => <input key={key} type="hidden" name={key} value={params[key]} />)}
        {params.sort && <input type="hidden" name="sort" value={params.sort} />}
        <input key={params.q ?? ""} name="q" defaultValue={params.q ?? ""} placeholder="Предмет, мануфактура, эпоха…" aria-label="Запрос по каталогу" className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-ink sm:px-4" />
        <button type="submit" className="flex min-h-12 min-w-12 items-center justify-center gap-2 border-l border-line px-3 text-sm text-ink hover:bg-elevated sm:px-5"><Search size={18} aria-hidden /><span className="sr-only sm:not-sr-only">Найти</span></button>
      </form>
      {keys.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Активные фильтры">
          {keys.map((key) => (
            <Link key={key} href={toggleCatalogFilter(params, key, params[key]!)} aria-label={`Убрать фильтр: ${filterLabel(key)}`} className="inline-flex min-h-10 max-w-full items-center gap-2 border border-line bg-surface px-3 py-1.5 text-xs text-ink hover:border-accent">
              <span className="min-w-0 [overflow-wrap:anywhere]">{filterLabel(key)}</span><X size={14} className="shrink-0" aria-hidden />
            </Link>
          ))}
          <Link href="/catalog" className="gallery-text-link text-xs">Сбросить всё</Link>
        </div>
      )}
    </div>
  );
}
