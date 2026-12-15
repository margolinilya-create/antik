import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFactoryReference, getFactorySlugs } from "@/lib/queries/marks";
import { getLandingItems } from "@/lib/queries/items";
import { getRelatedKnowledge, listKnowledgeBrands } from "@/lib/queries/knowledge";
import { getBrandIdentity } from "@/lib/knowledge/identity";
import { getBrandEditorial } from "@/lib/knowledge/editorial";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { BrandHeader } from "@/components/brands/BrandHeader";
import { BrandSectionNav, type BrandSectionLink } from "@/components/brands/BrandSectionNav";
import { BrandHistory } from "@/components/brands/BrandHistory";
import { BrandIdentity } from "@/components/brands/BrandIdentity";
import { BrandRelated } from "@/components/brands/BrandRelated";
import { BrandSource } from "@/components/brands/BrandSource";
import { ItemCard } from "@/components/catalog/ItemCard";
import { MarkCard } from "@/components/reference/MarkCard";
import { MarkTimeline } from "@/components/reference/MarkTimeline";
import { MarkServices } from "@/components/reference/MarkServices";
import { SourcesList } from "@/components/reference/SourcesList";
import { Breadcrumbs, type Crumb } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildFactoryJsonLd, buildFaqJsonLd, buildLinkListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { datedGuide, factoryTitle } from "@/lib/seo/reference";
import { truncateMeta } from "@/lib/seo/item-meta";
import { countryByCode } from "@/lib/reference/countries";
import { formatYears, isActiveInYear, timelineSpan } from "@/lib/reference/years";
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
  const guide = datedGuide(f);
  if (guide) return truncateMeta(guide.hint);
  const country = countryByCode(f.country_code);
  const plain = (f.reference_body_ru ?? "").replace(/^#+\s.*$/gm, "").replace(/[*_>#[\]()]/g, "");
  const lead = [
    `Марки фарфора ${f.name_ru}${f.name_original ? ` (${f.name_original})` : ""}`,
    [f.city, country?.name_ru, formatYears(f.active_from, f.active_to)].filter(Boolean).join(", "),
  ].join(" — ");
  return truncateMeta(`${lead}. ${plain || "Годы использования марок, надписи, датировка и источники."}`);
}

/** Для примера берём реальное пересечение периодов из опубликованных записей. */
function faq(f: FactoryReference) {
  if (f.marks.length === 0) return [];
  const span = timelineSpan(f.marks);
  const questions = [{
    q: "Как определить период по клейму?",
    a: "Сравните надпись, рисунок и цвет клейма на предмете с примерами в справочнике. Откройте похожее клеймо и проверьте признаки датировки и источники." +
      (span && span.min !== span.max ? ` Если знаете примерный год выпуска, выберите его на шкале (${span.min}–${span.max}).` : ""),
  }];
  const starts = new Set(f.marks.map((m) => m.year_from).filter((year) => year != null));
  const overlap = Array.from(starts, (year) => ({
    year,
    count: f.marks.filter((m) => isActiveInYear(m.year_from, m.year_to, year)).length,
  })).sort((a, b) => b.count - a.count)[0];
  if (overlap && overlap.count > 1) {
    questions.push({
      q: `Почему для ${overlap.year} года подходит несколько клейм?`,
      a: `На шкале для ${overlap.year} года совпадений — ${overlap.count}. Периоды использования клейм пересекаются, а шкала учитывает и первый, и последний год каждого периода. Чтобы различить варианты, сравните начертание букв и детали рисунка.`,
    });
  }
  return questions;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const f = await getFactoryReference((await params).maker);
  if (!f) return { title: "Фабрика не найдена", robots: { index: false, follow: false } };
  return pageMeta({ path: `/marki/${f.slug}`, title: factoryTitle(f), description: describe(f) });
}

export default async function FactoryPage({ params }: { params: Params }) {
  const f = await getFactoryReference((await params).maker);
  if (!f) notFound();

  const [items, brands, related] = await Promise.all([
    f.show_in_store ? getLandingItems("maker", f.slug) : Promise.resolve({ items: [], total: 0 }),
    listKnowledgeBrands(),
    getRelatedKnowledge({ makerSlug: f.slug, makerId: f.id, text: [f.name_ru, f.reference_body_ru].filter(Boolean).join(" ") }),
  ]);
  const country = countryByCode(f.country_code);
  const editorial = getBrandEditorial(f.slug, f.id);
  const identity = getBrandIdentity(f.slug, f.marks, f.id);
  const brandPage = brands.find((brand) => brand.slug === f.slug && brand.href === "/maker/" + f.slug);
  const questions = faq(f);
  const guide = datedGuide(f);
  const hasHistory = Boolean(f.reference_body_ru?.trim() || editorial?.timeline.length || editorial?.contextualImage);
  const hasSigns = Boolean(identity || editorial?.symbolHistory);
  const hasRelated = related.terms.length > 0 || related.posts.length > 0;
  const sections: BrandSectionLink[] = [
    ...(f.marks.length > 0 ? [{ id: "brand-marks", label: "Клейма" }] : []),
    ...(hasHistory ? [{ id: "brand-history", label: "История" }] : []),
    ...(hasSigns ? [{ id: "brand-signs", label: "Знаки" }] : []),
    ...(hasRelated ? [{ id: "brand-related", label: "По теме" }] : []),
    ...(items.items.length > 0 ? [{ id: "brand-items", label: "Предметы" }] : []),
  ];
  const crumbs: Crumb[] = [
    { name: "Главная", url: "/" },
    { name: "Коллекционеру", url: "/collectors" },
    { name: "Клейма", url: "/marki" },
    ...(country ? [{ name: country.name_ru, url: "/marki/strana/" + country.slug }] : []),
    { name: f.name_ru, url: "/marki/" + f.slug },
  ];

  return (
    <div className="space-y-10 sm:space-y-14">
      <JsonLd data={buildFactoryJsonLd(f)} />
      {f.marks.length > 0 && (
        <JsonLd data={buildLinkListJsonLd(f.marks.map((mark) => ({
          url: "/marki/" + f.slug + "/" + mark.slug,
          name: mark.name_ru,
        })))} />
      )}
      {questions.length > 0 && <JsonLd data={buildFaqJsonLd(questions)} />}
      <div className="space-y-5">
        <Breadcrumbs crumbs={crumbs} />
        <KnowledgeNav active="marks" />
      </div>
      <div className="space-y-4">
        <BrandHeader
          title={guide?.title ?? "Клейма: " + f.name_ru}
          originalName={f.name_original}
          meta={[guide && f.name_ru, country?.name_ru, f.city, formatYears(f.active_from, f.active_to)].filter((value): value is string => Boolean(value))}
          identity={identity}
          intro={editorial?.intro}
        />
        {brandPage && <Link href={brandPage.href} className="gallery-text-link">О мануфактуре</Link>}
      </div>
      <BrandSectionNav sections={sections} />

      {f.marks.length > 0 ? (
        <section id="brand-marks" aria-labelledby="brand-marks-title" className="scroll-mt-32 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-line pb-4">
            <h2 id="brand-marks-title" className="font-display text-3xl font-medium tracking-tight sm:text-4xl">Клейма мануфактуры</h2>
            <span className="text-sm text-muted">{f.marks.length}</span>
          </div>
          {guide && <p className="max-w-3xl leading-relaxed text-muted">{guide.hint}</p>}
          <MarkTimeline marks={f.marks} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
            {f.marks.map((mark) => <MarkCard key={mark.slug} mark={mark} />)}
          </div>
        </section>
      ) : <p className="text-base leading-relaxed text-muted">Клейма этой мануфактуры ещё не опубликованы.</p>}

      <MarkServices />
      <BrandHistory body={f.reference_body_ru} editorial={editorial} marks={f.marks} />
      <BrandIdentity identity={identity} symbolHistory={editorial?.symbolHistory} />

      {f.relations.length > 0 && (
        <section aria-labelledby="relations-title" className="max-w-3xl">
          <h2 id="relations-title" className="font-display text-3xl font-medium tracking-tight">Владельцы и преемники</h2>
          <ul className="mt-5 space-y-3 text-base leading-relaxed">
            {f.relations.map((relation) => (
              <li key={relation.direction + "-" + relation.other.slug + "-" + relation.relation}>
                {relation.year != null && <span className="mr-2 tabular-nums text-muted">{relation.year}</span>}
                <span className="text-muted">{RELATION[relation.relation][relation.direction]} </span>
                <Link href={"/marki/" + relation.other.slug} className="text-ink underline decoration-line underline-offset-4 hover:text-accent">{relation.other.name_ru}</Link>
                {relation.note_ru && <span className="text-muted"> — {relation.note_ru}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <BrandRelated terms={related.terms} posts={related.posts} />

      {items.items.length > 0 && (
        <section id="brand-items" aria-labelledby="brand-items-title" className="catalog-section scroll-mt-32">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line pb-4">
            <h2 id="brand-items-title" className="font-display text-3xl font-medium tracking-tight">Предметы в галерее</h2>
            <Link href={"/catalog?maker=" + encodeURIComponent(f.slug)} className="gallery-text-link">Все предметы мануфактуры</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
            {items.items.slice(0, 4).map((item) => <ItemCard key={item.id} item={item} />)}
          </div>
        </section>
      )}

      {questions.length > 0 && (
        <section aria-labelledby="faq-title" className="max-w-3xl">
          <h2 id="faq-title" className="font-display text-3xl font-medium tracking-tight">Вопросы</h2>
          <dl className="mt-5 space-y-5 text-base leading-relaxed">
            {questions.map((question) => (
              <div key={question.q}>
                <dt className="font-medium text-ink">{question.q}</dt>
                <dd className="mt-2 text-muted">{question.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <SourcesList sources={f.sources} />
      {!!editorial?.sources.length && (
        <details className="border-y border-line py-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm leading-7">Источники истории и иллюстраций</summary>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {editorial.sources.map((source) => <li key={source.url}><BrandSource href={source.url} label={source.title} /></li>)}
          </ul>
        </details>
      )}
      {f.reference_updated_at && <p className="text-xs text-muted">Обновлено: {formatDateMsk(f.reference_updated_at)}</p>}
    </div>
  );
}
