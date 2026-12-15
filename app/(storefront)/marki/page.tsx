import type { Metadata } from "next";
import Link from "next/link";
import { listReferenceFactories, searchMarks } from "@/lib/queries/marks";
import { MarkCard } from "@/components/reference/MarkCard";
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
  const [factories, results] = await Promise.all([
    active ? Promise.resolve([]) : listReferenceFactories(),
    active ? searchMarks(filters) : Promise.resolve({ marks: [], total: 0 }),
  ]);
  const pages = Math.max(1, Math.ceil(results.total / PAGE_SIZE));

  return (
    <div className="space-y-14">
      <div className="space-y-5">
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
        <p className="eyebrow text-accent">Справочник</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl">
          Справочник марок фарфора
        </h1>
        <div className="mt-6 space-y-4 text-[1.02rem] leading-relaxed text-muted">
          <p>
            Марка на донце — главный ключ к датировке фарфора. Здесь собраны марки фабрик с годами
            использования, надписями в оригинале и переводе, признаками, по которым одну марку
            отличают от другой, и источниками каждого факта.
          </p>
          <p>
            У каждой датировки указана достоверность: высокая — два независимых источника сходятся,
            средняя — один надёжный источник, низкая — источники расходятся или вторичны.
          </p>
        </div>
      </header>

      <section aria-labelledby="finder-title" className="border border-line bg-surface/60 p-5 sm:p-8">
        <h2 id="finder-title" className="mb-5 text-2xl font-light tracking-tight">
          Определитель
        </h2>
        <MarkFinder filters={filters} />
      </section>

      {active ? (
        <section aria-labelledby="results-title">
          <div className="mb-8 flex items-end justify-between border-b border-line pb-4">
            <h2 id="results-title" className="text-2xl font-light tracking-tight">
              Найденные марки
            </h2>
            <span className="eyebrow">{results.total}</span>
          </div>
          {results.marks.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {results.marks.map((m) => (
                <MarkCard key={`${m.maker_slug}/${m.slug}`} mark={m} />
              ))}
            </div>
          ) : (
            <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
              Ничего не найдено. Попробуйте написать надпись латиницей или убрать фильтр цвета.
            </p>
          )}
          {pages > 1 && (
            <nav aria-label="Страницы выдачи" className="mt-10 flex justify-between text-sm">
              {filters.page > 1 ? (
                <Link href={`/marki${filtersToQuery(filters, { page: filters.page - 1 })}`} className="link-underline">
                  ← Назад
                </Link>
              ) : (
                <span />
              )}
              <span className="text-faint">
                {filters.page} из {pages}
              </span>
              {filters.page < pages ? (
                <Link href={`/marki${filtersToQuery(filters, { page: filters.page + 1 })}`} className="link-underline">
                  Дальше →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      ) : factories.length > 0 ? (
        <section aria-labelledby="countries-title" className="space-y-12">
          <h2 id="countries-title" className="sr-only">
            Фабрики по странам
          </h2>
          {groupByCountry(factories).map(({ country, slug, list }) => (
            <div key={slug || "other"}>
              <h3 className="border-b border-line pb-3 font-display text-2xl font-medium">
                {country ? (
                  <Link href={`/marki/strana/${country.slug}`} className="hover:text-accent">
                    {country.name_ru}
                  </Link>
                ) : (
                  "Другие страны"
                )}
              </h3>
              <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((f) => (
                  <li key={f.slug}>
                    <Link href={`/marki/${f.slug}`} className="text-ink hover:text-accent">
                      {f.name_ru}
                    </Link>
                    <span className="ml-2 text-sm text-faint">
                      {formatYears(f.active_from, f.active_to)}
                      {f.mark_count > 0 && ` · марок: ${f.mark_count}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : (
        <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          Справочник наполняется: первые фабрики появятся в ближайшее время.
        </p>
      )}

      <MarkServices />
      <section>
        <h2 className="text-2xl font-light tracking-tight">Датирующие надписи</h2>
        <p className="mt-3 max-w-2xl text-muted">
          «Made in Germany», «Bavaria», «West Germany» и другие надписи рядом с маркой сужают
          датировку предмета, даже если сама марка неизвестна.
        </p>
        <Link href="/marki/priznaki" className="mt-4 inline-block text-accent link-underline pb-0.5">
          Все датирующие надписи →
        </Link>
      </section>
    </div>
  );
}
