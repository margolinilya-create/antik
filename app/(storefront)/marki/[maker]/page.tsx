import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFactoryReference, getFactorySlugs } from "@/lib/queries/marks";
import { getLandingItems } from "@/lib/queries/items";
import { ItemCard } from "@/components/catalog/ItemCard";
import { MarkCard } from "@/components/reference/MarkCard";
import { MarkTimeline } from "@/components/reference/MarkTimeline";
import { SourcesList } from "@/components/reference/SourcesList";
import { RichText } from "@/components/content/RichText";
import { Breadcrumbs, type Crumb } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildFactoryJsonLd, buildFaqJsonLd, buildLinkListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { factoryTitle } from "@/lib/seo/reference";
import { truncateMeta } from "@/lib/seo/item-meta";
import { countryByCode } from "@/lib/reference/countries";
import { formatYears, timelineSpan } from "@/lib/reference/years";
import { formatDateMsk } from "@/lib/format";
import type { FactoryReference, FactoryRelation } from "@/lib/reference/types";

export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ maker: string }>;

export async function generateStaticParams() {
  return (await getFactorySlugs()).map((maker) => ({ maker }));
}

/** Связь A → B: подпись со стороны текущей фабрики (direction «from» — она A). */
const RELATION: Record<FactoryRelation["relation"], { from: string; to: string }> = {
  acquired: { from: "Приобрела фабрику", to: "Приобретена фабрикой" },
  renamed: { from: "Переименована в", to: "Прежнее название —" },
  successor: { from: "Преемник фабрики", to: "Предшественник фабрики" },
  branch: { from: "Филиал фабрики", to: "Филиал —" },
  decorated_for: { from: "Расписывала фарфор фабрики", to: "Фарфор расписывала мастерская" },
};

function describe(f: FactoryReference): string {
  const country = countryByCode(f.country_code);
  const plain = (f.reference_body_ru ?? "").replace(/^#+\s.*$/gm, "").replace(/[*_>#[\]()]/g, "");
  const lead = [
    `Марки фарфора ${f.name_ru}${f.name_original ? ` (${f.name_original})` : ""}`,
    [f.city, country?.name_ru, formatYears(f.active_from, f.active_to)].filter(Boolean).join(", "),
  ].join(" — ");
  return truncateMeta(`${lead}. ${plain || "Годы использования марок, надписи, датировка и источники."}`);
}

/** Вопросы только из данных справочника: число марок и их годы, без утверждений сверх базы. */
function faq(f: FactoryReference) {
  if (f.marks.length === 0) return [];
  const span = timelineSpan(f.marks);
  const range = span ? ` — с ${span.min} по ${span.max} год` : "";
  return [
    {
      q: `Как датировать фарфор ${f.name_ru} по клейму?`,
      a: `Сравните марку на предмете с марками фабрики в справочнике: их ${f.marks.length}${range}. У каждой указаны годы использования, признаки, по которым её отличают от соседних, и достоверность датировки.`,
    },
    {
      q: `Какие марки ${f.name_ru} описаны в справочнике?`,
      a: f.marks.map((m) => `${m.name_ru} (${formatYears(m.year_from, m.year_to)})`).join("; ") + ".",
    },
  ];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const f = await getFactoryReference((await params).maker);
  if (!f) return { title: "Фабрика не найдена", robots: { index: false, follow: false } };
  return pageMeta({ path: `/marki/${f.slug}`, title: factoryTitle(f), description: describe(f) });
}

export default async function FactoryPage({ params }: { params: Params }) {
  const f = await getFactoryReference((await params).maker);
  if (!f) notFound();

  const country = countryByCode(f.country_code);
  const items = f.show_in_store ? await getLandingItems("maker", f.slug) : { items: [], total: 0 };
  const questions = faq(f);
  const crumbs: Crumb[] = [
    { name: "Главная", url: "/" },
    { name: "Справочник марок", url: "/marki" },
    ...(country ? [{ name: country.name_ru, url: `/marki/strana/${country.slug}` }] : []),
    { name: f.name_ru, url: `/marki/${f.slug}` },
  ];

  return (
    <div className="space-y-14">
      <JsonLd data={buildFactoryJsonLd(f)} />
      {f.marks.length > 0 && (
        <JsonLd
          data={buildLinkListJsonLd(
            f.marks.map((m) => ({ url: `/marki/${f.slug}/${m.slug}`, name: m.name_ru })),
          )}
        />
      )}
      {questions.length > 0 && <JsonLd data={buildFaqJsonLd(questions)} />}
      <Breadcrumbs crumbs={crumbs} />

      <header className="max-w-3xl">
        <p className="eyebrow text-accent">Справочник марок</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl">
          Марки {f.name_ru}
        </h1>
        <p className="mt-4 text-[0.72rem] uppercase tracking-[0.16em] text-faint">
          {[f.name_original, f.city, country?.name_ru, formatYears(f.active_from, f.active_to)]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>

      <MarkTimeline marks={f.marks} />

      <section aria-labelledby="marks-title">
        <div className="mb-8 flex items-end justify-between border-b border-line pb-4">
          <h2 id="marks-title" className="text-2xl font-light tracking-tight">
            Марки фабрики
          </h2>
          <span className="eyebrow">{f.marks.length}</span>
        </div>
        {f.marks.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {f.marks.map((m) => (
              <MarkCard key={m.slug} mark={m} />
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
            Марки этой фабрики готовятся к публикации.
          </p>
        )}
      </section>

      {f.reference_body_ru && (
        <section aria-labelledby="history-title" className="max-w-3xl">
          <h2 id="history-title" className="mb-6 text-2xl font-light tracking-tight">
            История фабрики
          </h2>
          <RichText text={f.reference_body_ru} />
        </section>
      )}

      {f.relations.length > 0 && (
        <section aria-labelledby="relations-title" className="max-w-3xl">
          <h2 id="relations-title" className="text-2xl font-light tracking-tight">
            Владельцы и преемники
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {f.relations.map((r) => (
              <li key={`${r.direction}-${r.other.slug}-${r.relation}`}>
                {r.year != null && <span className="mr-2 tabular-nums text-faint">{r.year}</span>}
                <span className="text-muted">{RELATION[r.relation][r.direction]} </span>
                <Link href={`/marki/${r.other.slug}`} className="text-ink link-underline hover:text-accent">
                  {r.other.name_ru}
                </Link>
                {r.note_ru && <span className="text-muted"> — {r.note_ru}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.items.length > 0 && (
        <section aria-labelledby="gallery-title" className="catalog-section">
          <div className="mb-8 flex items-end justify-between border-b border-line pb-4">
            <h2 id="gallery-title" className="text-2xl font-light tracking-tight">
              Предметы {f.name_ru} в галерее
            </h2>
            <Link href={`/maker/${f.slug}`} className="text-sm text-accent link-underline pb-0.5">
              Все предметы →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
            {items.items.slice(0, 4).map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {questions.length > 0 && (
        <section aria-labelledby="faq-title" className="max-w-3xl">
          <h2 id="faq-title" className="text-2xl font-light tracking-tight">
            Вопросы
          </h2>
          <dl className="mt-4 space-y-5">
            {questions.map((q) => (
              <div key={q.q}>
                <dt className="font-medium text-ink">{q.q}</dt>
                <dd className="mt-1 text-muted">{q.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <SourcesList sources={f.sources} />

      {f.reference_updated_at && (
        <p className="text-xs text-faint">Обновлено: {formatDateMsk(f.reference_updated_at)}</p>
      )}
    </div>
  );
}
