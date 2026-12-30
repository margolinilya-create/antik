import type { Metadata } from "next";
import Link from "next/link";
import { getDatingClue, getMarkFacets, listReferenceFactories, searchMarks } from "@/lib/queries/marks";
import { MarkCard } from "@/components/reference/MarkCard";
import { MotifLinks } from "@/components/reference/MotifLinks";
import { MarkFinder } from "@/components/reference/MarkFinder";
import { MarkServices } from "@/components/reference/MarkServices";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { pageMeta } from "@/lib/seo/meta";
import { countryByCode } from "@/lib/reference/countries";
import { formatYears } from "@/lib/reference/years";
import {
  filtersToQuery,
  hasActiveFilters,
  PAGE_SIZE,
  parseMarkFilters,
} from "@/lib/reference/filters";
import type { FactorySummary } from "@/lib/reference/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TITLE = "Клейма фарфора по годам — определитель и справочник";
const DESCRIPTION =
  "Марки и клейма фарфоровых фабрик России и мира: годы использования, надписи с переводом, признаки датировки и источники. Определитель по надписи, цвету и изображению.";

/** Выдача определителя (любой фильтр или страница > 1) — noindex, follow без canonical (§8). */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = parseMarkFilters(await searchParams);
  if (hasActiveFilters(filters)) {
    return pageMeta({ path: null, title: TITLE, description: DESCRIPTION, robots: { index: false, follow: true } });
  }
  return pageMeta({ path: "/marki", title: TITLE, description: DESCRIPTION });
}

function groupByCountry(factories: FactorySummary[]) {
  const groups = new Map<string, FactorySummary[]>();
  for (const f of factories) {
    const key = countryByCode(f.country_code)?.slug ?? "";
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  return [...groups.entries()]
    .map(([slug, list]) => ({ country: countryByCode(list[0].country_code), slug, list }))
    .sort((a, b) => (a.country?.name_ru ?? "яяя").localeCompare(b.country?.name_ru ?? "яяя", "ru"));
}

export default async function MarksHubPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseMarkFilters(await searchParams);
  const active = hasActiveFilters(filters);
  const [factories, results, facets, sovietClue] = await Promise.all([
    active ? Promise.resolve([]) : listReferenceFactories(),
    active ? searchMarks(filters) : { marks: [], total: 0, explanation: undefined },
    getMarkFacets(),
    filters.country === "sssr" ? getDatingClue("made-in-ussr") : null,
  ]);
  const pages = Math.max(1, Math.ceil(results.total / PAGE_SIZE));

  return (
    <div className="space-y-7 sm:space-y-10">
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
          ]}
        />
        <KnowledgeNav active="marks" />
      </div>

      <header className="max-w-3xl">
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Справочник марок фарфора
        </h1>
        <Link href="/marki/priznaki" className="gallery-text-link mt-3">Датирующие надписи →</Link>
      </header>

      <section aria-labelledby="finder-title">
        <h2 id="finder-title" className="sr-only">Определитель</h2>
        <MarkFinder filters={filters} counts={facets} />
        {!active && <div className="mt-7"><MotifLinks counts={facets.motif} /></div>}
      </section>

      {active ? (
        <section id="results" className="scroll-mt-28" aria-labelledby="results-title">
          <div className="mb-8 flex items-end justify-between border-b border-line pb-4">
            <h2 id="results-title" className="text-2xl font-light tracking-tight">
              Найденные марки
            </h2>
            <span className="eyebrow">{results.total}</span>
          </div>
          {results.explanation && <p className="mb-5 text-sm text-muted">Клейма по запросу «{results.explanation}»</p>}
          {results.marks.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {results.marks.map((m) => (
                <MarkCard key={`${m.maker_slug}/${m.slug}`} mark={m} />
              ))}
            </div>
          ) : (
            <div className="space-y-3 border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
              <p>{results.total ? "На этой странице больше нет клейм." : "По выбранным признакам клейм не найдено."}</p>
              {sovietClue && <Link href={`/marki/priznaki/${sovietClue.slug}`} className="gallery-text-link">Как датировать надпись Made in USSR →</Link>}
              <p><Link className="gallery-text-link" href={results.total ? "/marki" + filtersToQuery(filters, { page: 1 }) + "#results" : "/marki"}>
                {results.total ? "К первой странице" : "Сбросить условия поиска"}
              </Link></p>
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Страницы выдачи" className="mt-10 flex justify-between text-sm">
              {filters.page > 1 ? (
                <Link href={`/marki${filtersToQuery(filters, { page: filters.page - 1 })}#results`} className="link-underline">
                  ← Назад
                </Link>
              ) : (
                <span />
              )}
              <span className="text-faint">
                {filters.page} из {pages}
              </span>
              {filters.page < pages ? (
                <Link href={`/marki${filtersToQuery(filters, { page: filters.page + 1 })}#results`} className="link-underline">
                  Дальше →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      ) : factories.length > 0 ? (
        <section aria-labelledby="countries-title" className="space-y-7 sm:space-y-10">
          <h2 id="countries-title" className="sr-only">
            Фабрики по странам
          </h2>
          {groupByCountry(factories).map(({ country, slug, list }) => (
            <div key={slug || "other"}>
              <h3 className="border-b border-line pb-3 font-display text-2xl font-medium">
                {country ? (
                  <Link href={`/marki/strana/${country.slug}`} className="inline-flex min-h-11 items-center hover:text-accent">
                    {country.name_ru}
                  </Link>
                ) : (
                  "Другие страны"
                )}
              </h3>
              <ul className="mt-4 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((f) => (
                  <li key={f.slug}>
                    <Link href={`/marki/${f.slug}`} className="inline-flex min-h-11 items-center text-ink hover:text-accent">
                      {f.name_ru}
                    </Link>
                    <span className="ml-2 text-sm text-faint">
                      {[f.active_from || f.active_to ? formatYears(f.active_from, f.active_to) : null, f.mark_count ? "марок: " + f.mark_count : null].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : (
        <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          Опубликованных фабрик пока нет.
        </p>
      )}

      <details className="border-y border-line py-3">
        <summary className="cursor-pointer py-3 font-medium">Как оценить достоверность датировки</summary>
        <p className="max-w-2xl pb-3 leading-relaxed text-muted">Высокая — два независимых источника сходятся, средняя — один надёжный источник, низкая — источники расходятся или вторичны. Сверяйте марку с формой, декором и материалом предмета.</p>
      </details>
      <MarkServices />
    </div>
  );
}
