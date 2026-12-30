import type { Metadata } from "next";
import Link from "next/link";
import { getDatingClue, getMarkFacets, listReferenceFactories, searchMarks } from "@/lib/queries/marks";
import { MarkCard } from "@/components/reference/MarkCard";
import { FactorySample } from "@/components/reference/FactorySample";
import { ArrowRight } from "lucide-react";
import { MarkFinder } from "@/components/reference/MarkFinder";
import { MarkServices } from "@/components/reference/MarkServices";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { pageMeta } from "@/lib/seo/meta";
import { countryByCode } from "@/lib/reference/countries";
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
  const params = await searchParams;
  const filters = parseMarkFilters(params);
  if (hasActiveFilters(filters) || params.all === "1") {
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
  const params = await searchParams;
  const filters = parseMarkFilters(params);
  const active = hasActiveFilters(filters) || params.all === "1";
  const [factories, results, facets, sovietClue] = await Promise.all([
    active ? Promise.resolve([]) : listReferenceFactories(),
    active ? searchMarks(filters) : { marks: [], total: 0, explanation: undefined },
    getMarkFacets(),
    filters.country === "sssr" ? getDatingClue("made-in-ussr") : null,
  ]);
  const total = active ? results.total : factories.reduce((n, f) => n + f.mark_count, 0);
  const resultsHref = (page: number) => "/marki" + (filtersToQuery(filters, { page }) || "?all=1") + "#results";
  const pages = Math.max(1, Math.ceil(results.total / PAGE_SIZE));

  return (
    <div className="k-page k-finder-page scroll-mt-24" id="results">
      <Breadcrumbs structuredOnly
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
          ]}
        />
      <KnowledgeNav active="marks" back={active ? { href: "/marki", label: "Определитель" } : undefined} />
      <MarkFinder filters={filters} counts={facets} results={active} total={total} />
      {active ? (
        <section className="k-result-list" aria-labelledby="results-title">
          <h2 className="sr-only">Найденные марки</h2>
          {results.explanation && <p className="mb-5 text-sm text-muted">Клейма по запросу «{results.explanation}»</p>}
          {filters.year != null && results.marks.some(m => m.year_from == null || m.year_to == null) && (
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              Для клейм с пометкой «с» или «до» совпадение предварительное. Известна только одна граница периода.
            </p>
          )}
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
              <p><Link className="gallery-text-link" href={results.total ? resultsHref(1) : "/marki"}>
                {results.total ? "К первой странице" : "Сбросить условия поиска"}
              </Link></p>
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Страницы выдачи" className="mt-10 flex justify-between text-sm">
              {filters.page > 1 ? (
                <Link href={resultsHref(filters.page - 1)} className="link-underline">
                  ← Назад
                </Link>
              ) : (
                <span />
              )}
              <span className="text-faint">
                {filters.page} из {pages}
              </span>
              {filters.page < pages ? (
                <Link href={resultsHref(filters.page + 1)} className="link-underline">
                  Дальше →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      ) : factories.length > 0 ? (
        <div className="k-pair k-section">
          <section>
            <h2>По странам</h2>
            <div className="k-countries">
              {groupByCountry(factories).map(({ country, slug, list }) => country && (
                <Link key={slug} href={"/marki/strana/" + slug}>
                  <span>{country.name_ru} <sup className="k-count">{list.reduce((n, f) => n + f.mark_count, 0)}</sup></span>
                  <ArrowRight size={18} aria-hidden />
                </Link>
              ))}
            </div>
            <Link href="/marki/priznaki" className="gallery-text-link mt-6">Датирующие надписи <ArrowRight size={18} aria-hidden /></Link>
          </section>
          <section>
            <div className="flex items-center justify-between"><h2>По фабрикам</h2><Link href="/brands" className="gallery-text-link">Все <ArrowRight size={17} aria-hidden /></Link></div>
            <div className="k-factories">
              {[...factories].sort((a, b) => Number(b.slug === "meissen") - Number(a.slug === "meissen") || b.mark_count - a.mark_count).slice(0, 4).map(f => (
                <Link key={f.slug} href={"/marki/" + f.slug}>
                  <FactorySample factory={f} small />
                  <span>{f.name_ru}<small>{countryByCode(f.country_code)?.name_ru} · Клейм {f.mark_count}</small></span>
                  <ArrowRight size={18} aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        </div>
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
