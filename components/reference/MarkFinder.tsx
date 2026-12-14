import Link from "next/link";
import { COUNTRIES } from "@/lib/reference/countries";
import { COLORS, MARK_TYPES, MOTIFS } from "@/lib/reference/vocab";
import { filtersToQuery, type MarkFilters } from "@/lib/reference/filters";

const field =
  "mt-1 w-full border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent";

/** Определитель: обычная GET-форма на /marki — работает без JS, адрес выдачи можно сохранить. */
export function MarkFinder({ filters }: { filters: MarkFilters }) {
  // При смене URL React иначе оставляет предыдущий выбор в неконтролируемых select.
  const query = filtersToQuery(filters);
  return (
    <form key={query} action="/marki" method="get" role="search" aria-label="Определитель марок" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-sm text-muted sm:col-span-2 lg:col-span-3">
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
      <label className="text-sm text-muted">
        Страна
        <select name="country" defaultValue={filters.country ?? ""} className={field}>
          <option value="">Любая</option>
          {COUNTRIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name_ru}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-muted">
        Цвет марки
        <select name="color" defaultValue={filters.color ?? ""} className={field}>
          <option value="">Любой</option>
          {Object.entries(COLORS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.ru}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-muted">
        Что изображено
        <select name="motif" defaultValue={filters.motif ?? ""} className={field}>
          <option value="">Что угодно</option>
          {Object.entries(MOTIFS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-muted">
        Как нанесена
        <select name="type" defaultValue={filters.type ?? ""} className={field}>
          <option value="">Любой способ</option>
          {Object.entries(MARK_TYPES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-muted">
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
      <div className="flex items-end gap-4">
        <button
          type="submit"
          className="bg-ink px-6 py-2.5 text-sm uppercase tracking-[0.14em] text-bg transition-colors hover:bg-accent"
        >
          Найти марку
        </button>
        {query ? (
          <Link href="/marki" className="pb-2 text-sm text-muted link-underline">Сбросить</Link>
        ) : (
          <button type="reset" className="pb-2 text-sm text-muted link-underline">Сбросить</button>
        )}
      </div>
    </form>
  );
}
