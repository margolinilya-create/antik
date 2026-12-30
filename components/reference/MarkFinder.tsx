import Link from "next/link";
import type { FacetCounts } from "@/lib/reference/facets";
import { COUNTRIES } from "@/lib/reference/countries";
import { COLORS, MARK_TYPES, MOTIFS } from "@/lib/reference/vocab";
import { filtersToQuery, type MarkFilters } from "@/lib/reference/filters";

const field =
  "mt-1 min-h-11 w-full min-w-0 border border-line bg-surface px-3 py-2 text-base text-ink focus:border-accent";

/** Определитель: обычная GET-форма на /marki — работает без JS, адрес выдачи можно сохранить. */
export function MarkFinder({ filters, counts }: { filters: MarkFilters; counts: FacetCounts }) {
  // Старый адрес с пустым фильтром должен показывать, что именно выбрано.
  function option(field: keyof FacetCounts, key: string, label: string) {
    const count = counts[field].get(key) ?? 0;
    if (!count && filters[field] !== key) return null;
    return <option key={key} value={key}>{label} ({count})</option>;
  }

  // При смене URL React иначе оставляет предыдущий выбор в неконтролируемых select.
  const query = filtersToQuery(filters);
  return (
    <form key={query} action="/marki#results" method="get" role="search" aria-label="Определитель марок" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {filters.maker && <input type="hidden" name="maker" value={filters.maker} />}
      <label className="col-span-2 min-w-0 text-sm text-muted lg:col-span-3">
        Надпись, фабрика или описание марки
        <input
          type="search"
          name="q"
          defaultValue={filters.q ?? ""}
          maxLength={100}
          placeholder="Например: Kuznetsov, Bavaria, мечи"
          className={field}
        />
      </label>
      {query && <p className="col-span-2 text-xs text-muted lg:col-span-3">В скобках указано число клейм во всём справочнике.</p>}
      <label className="flex min-w-0 flex-col justify-end text-sm text-muted">
        Страна
        <select name="country" defaultValue={filters.country ?? ""} className={field}>
          <option value="">Любая</option>
          {COUNTRIES.map(c => option("country", c.slug, c.name_ru))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col justify-end text-sm text-muted">
        Цвет марки
        <select name="color" defaultValue={filters.color ?? ""} className={field}>
          <option value="">Любой</option>
          {Object.entries(COLORS).map(([k, v]) => option("color", k, v.ru))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col justify-end text-sm text-muted">
        Что изображено
        <select name="motif" defaultValue={filters.motif ?? ""} className={field}>
          <option value="">Что угодно</option>
          {Object.entries(MOTIFS).map(([k, v]) => option("motif", k, v))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col justify-end text-sm text-muted">
        Как нанесена
        <select name="type" defaultValue={filters.type ?? ""} className={field}>
          <option value="">Любой способ</option>
          {Object.entries(MARK_TYPES).map(([k, v]) => option("type", k, v))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col justify-end text-sm text-muted">
        Год (если известен примерно)
        <input
          type="number"
          name="year"
          inputMode="numeric"
          min={1500}
          max={2100}
          defaultValue={filters.year ?? ""}
          className={field}
        />
      </label>
      <div className="col-span-2 flex flex-wrap items-end gap-x-4 lg:col-span-1">
        <button
          type="submit"
          className="min-h-11 bg-accent px-4 py-2.5 text-sm text-bg transition-colors hover:bg-ink"
        >
          Найти марку
        </button>
        {query ? (
          <Link href="/marki" className="inline-flex min-h-11 items-center text-sm text-muted link-underline">Сбросить</Link>
        ) : (
          <button type="reset" className="inline-flex min-h-11 items-center text-sm text-muted link-underline">Сбросить</button>
        )}
      </div>
    </form>
  );
}
