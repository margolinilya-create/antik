import Link from "next/link";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import type { FacetCounts } from "@/lib/reference/facets";
import { COUNTRIES } from "@/lib/reference/countries";
import { COLORS, MARK_TYPES, MOTIFS } from "@/lib/reference/vocab";
import { filtersToQuery, type MarkFilters } from "@/lib/reference/filters";
import { MotifLinks } from "./MotifLinks";

type Props = { filters: MarkFilters; counts: FacetCounts; total?: number; results?: boolean };

export function MarkFinder({ filters, counts, total = 0, results = false }: Props) {
  function field(name: keyof FacetCounts, title: string, values: [string, string][]) {
    return (
      <select aria-label={title} name={name} defaultValue={filters[name] ?? ""}>
        <option value="">{title}</option>
        {values.map(([value, label]) => {
          const count = counts[name].get(value) ?? 0;
          if (!count && filters[name] !== value) return null;
          return <option key={value} value={value}>{label} ({count})</option>;
        })}
      </select>
    );
  }
  const query = filtersToQuery(filters);
  return (
    <form key={query} action="/marki#results" method="get" role="search" aria-label="Определитель марок"
      className={results ? "k-finder k-results" : "k-finder"}>
      {filters.maker && <input type="hidden" name="maker" value={filters.maker} />}
      <input type="hidden" name="all" value="1" />
      <div className="k-intro">
        <div>
          {results ? <Link className="k-return" href="/marki">← Определитель клейм</Link> :
            <p className="k-label">Справочник · Клейм {total}</p>}
          <h1 id="results-title">
            {filters.motif ? MOTIFS[filters.motif] : "Клейма фарфора"}
            {results && <sup className="k-count">{total}</sup>}
          </h1>
        </div>
        <div>
          <div className="k-search">
            <Search size={19} aria-hidden />
            <input type="search" aria-label="Надпись, фабрика или описание марки" name="q" defaultValue={filters.q ?? ""}
              maxLength={100} placeholder="Фабрика или надпись" />
            <button type="submit">Найти</button>
          </div>
          {!results && <p className="mt-2 text-sm text-muted">Например, <Link className="underline" href="/marki?q=Meissen">Meissen</Link>, <Link className="underline" href="/marki?q=ЛФЗ">ЛФЗ</Link> или <Link className="underline" href="/marki?q=KPM">KPM</Link></p>}
        </div>
      </div>
      {!results && counts.motif.size > 0 && (
        <div className="k-motifs">
          <h2>Что на клейме?</h2>
          <MotifLinks counts={counts.motif} />
        </div>
      )}
      <div className="k-filters">
        {results && <details className="k-toggle">
          <summary><SlidersHorizontal size={16} aria-hidden /> Фильтры</summary>
        </details>}
        <div className="k-fields">
          {field("country", "Страна", COUNTRIES.map(c => [c.slug, c.name_ru]))}
          {field("color", "Цвет", Object.entries(COLORS).map(([k, v]) => [k, v.ru]))}
          {field("type", "Нанесение", Object.entries(MARK_TYPES))}
          {field("motif", "Рисунок", Object.entries(MOTIFS))}
          <input type="number" aria-label="Год" placeholder="Год" name="year" inputMode="numeric"
            min={1500} max={2100} defaultValue={filters.year ?? ""} />
          <button type="submit" className="gallery-primary">{results ? "Применить" : "Показать клейма"} <ArrowRight size={18} aria-hidden /></button>
        </div>
        {results ? <Link href="/marki" className="k-reset">Сбросить <X size={15} aria-hidden /></Link> :
          <button type="reset" className="k-reset">Сбросить</button>}
      </div>
      {results && <p className="k-hint">Числа в фильтрах указаны для всего справочника.</p>}
    </form>
  );
}
