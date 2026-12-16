import Link from "next/link";
import { CatalogSearch } from "./CatalogSearch";
import { X } from "lucide-react";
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
    <>
      <CatalogSearch compact query={params.q}>
        {keys.filter((key) => key !== "q").map((key) => <input key={key} type="hidden" name={key} value={params[key]} />)}
        {params.sort && <input type="hidden" name="sort" value={params.sort} />}
      </CatalogSearch>
      {keys.length > 0 && (
        <div className="col-span-full flex flex-wrap items-center gap-2" aria-label="Активные фильтры">
          {keys.map((key) => (
            <Link key={key} href={toggleCatalogFilter(params, key, params[key]!)} aria-label={`Убрать фильтр: ${filterLabel(key)}`} className="inline-flex min-h-10 max-w-full items-center gap-2 border border-line bg-surface px-3 py-1.5 text-xs text-ink hover:border-accent">
              <span className="min-w-0 [overflow-wrap:anywhere]">{filterLabel(key)}</span><X size={14} className="shrink-0" aria-hidden />
            </Link>
          ))}
          <Link href="/catalog" className="gallery-text-link text-xs">Сбросить всё</Link>
        </div>
      )}
    </>
  );
}
