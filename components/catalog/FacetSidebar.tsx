"use client";

import { useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Facets } from "@/types/database";
import { toggleCatalogFilter, activeCatalogKeys } from "@/lib/catalog-filters";

type Params = Record<string, string | undefined>;

function FacetGroup({
  title,
  facetKey,
  values,
  params,
  onSelect,
}: {
  title: string;
  facetKey: string;
  values: { slug: string; name: string; count: number }[];
  params: Params;
  onSelect: () => void;
}) {
  const [expanded, setExpanded] = useState(facetKey === "category" || Boolean(params[facetKey]?.trim()));
  const contentId = `catalog-facet-${facetKey}`;
  if (values.length === 0) return null;
  return (
    <div className="border-b border-line py-2">
      <h2>
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={contentId}
          className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-display text-xl font-medium text-ink lg:text-2xl"
        >
          {facetKey === "category" ? (
            <><span className="lg:hidden">{title}</span><span className="hidden lg:inline">Разделы</span></>
          ) : title}
          <span aria-hidden className="font-sans text-sm text-muted">{expanded ? "−" : "+"}</span>
        </button>
      </h2>
      <ul id={contentId} className={`${expanded ? "block" : "hidden"} py-2`}>
        {values.map((v) => {
          const active = params[facetKey] === v.slug;
          return (
            <li key={v.slug}>
              <Link
                href={toggleCatalogFilter(params, facetKey, v.slug)}
                onClick={onSelect}
                className={`flex min-h-11 items-center justify-between gap-2 text-sm transition-colors hover:text-accent lg:min-h-10 ${
                  active ? "font-medium text-accent" : "text-ink/80"
                }`}
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {active && "✓ "}
                  {v.name}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted">{v.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FacetSidebar({
  facets,
  params,
  total,
}: {
  facets: Facets;
  params: Params;
  total: number;
}) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const activeKeys = activeCatalogKeys(params);
  const hasActive = activeKeys.length > 0;
  const groups = [
    { title: "Категория", facetKey: "category", values: facets.categories },
    { title: "Эпоха", facetKey: "era", values: facets.eras },
    { title: "Мастер / автор", facetKey: "maker", values: facets.makers },
    { title: "Материал", facetKey: "material", values: facets.materials },
  ];
  function closeFilters() {
    setOpen(false);
    // На desktop переключатель скрыт и не принимает фокус.
    toggleRef.current?.focus({ preventScroll: true });
  }
  function showResults() {
    setOpen(false);
    requestAnimationFrame(() => {
      const results = document.getElementById("catalog-results");
      results?.focus({ preventScroll: true });
      results?.scrollIntoView({ block: "start" });
    });
  }
  return (
    <aside className="contents">
      {/* Mobile: collapse facets behind a toggle so products show first. */}
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="catalog-facets"
        className="col-start-2 row-start-2 flex min-h-12 items-center justify-center gap-2 border border-muted px-3 text-sm font-medium text-ink hover:text-accent lg:hidden"
      >
        {open ? <X size={17} aria-hidden /> : <SlidersHorizontal size={17} aria-hidden />}
        <span>Фильтры{hasActive && <span className="max-[380px]:sr-only"> · {activeKeys.length}</span>}</span>
      </button>

      <div id="catalog-facets" className={`${open ? "block" : "hidden"} col-span-full border-t border-line lg:col-end-2 lg:block`}>
        {hasActive && (
          <Link
            href="/catalog"
            onClick={closeFilters}
            className="gallery-text-link mb-3"
          >
            ✕ Сбросить фильтры
          </Link>
        )}
        {groups.map((group) => (
          <FacetGroup
            key={`${group.facetKey}:${params[group.facetKey] ?? ""}`}
            {...group}
            params={params}
            onSelect={closeFilters}
          />
        ))}
        {facets.price && facets.price.min != null && (
          <div className="py-4 text-sm text-ink/80">
            <h2 className="mb-2 font-display text-lg font-medium text-ink">Цена</h2>
            от {formatPrice(facets.price.min)} до {formatPrice(facets.price.max)}
          </div>
        )}
        <button type="button" onClick={showResults} className="gallery-primary mt-5 w-full lg:hidden">
          Показать предметы — {total.toLocaleString("ru-RU")}
        </button>
      </div>
    </aside>
  );
}

