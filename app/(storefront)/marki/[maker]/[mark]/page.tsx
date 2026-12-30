import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getFactoryReference,
  getMark,
  getMarkParams,
  listConfusableMarks,
  listItemsWithMark,
} from "@/lib/queries/marks";
import { ItemCard } from "@/components/catalog/ItemCard";
import { ConfidenceBadge } from "@/components/reference/ConfidenceBadge";
import { MarkCard } from "@/components/reference/MarkCard";
import { MarkFacts } from "@/components/reference/MarkFacts";
import { MarkGallery } from "@/components/reference/MarkGallery";
import { articlesForMark } from "@/lib/queries/knowledge";
import { ReadingLinks } from "@/components/knowledge/ReadingLinks";
import { getBrandEditorial } from "@/lib/knowledge/editorial";
import { SourcesList } from "@/components/reference/SourcesList";
import { RichText } from "@/components/content/RichText";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { ARTICLE_BODY_ID, buildImageObjectJsonLd, buildMarkJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { isMarkIndexable, markDescription, markTitle } from "@/lib/seo/reference";
import { neighbors } from "@/lib/reference/map";
import { formatYears } from "@/lib/reference/years";
import { formatDateMsk } from "@/lib/format";

export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ maker: string; mark: string }>;

export async function generateStaticParams() {
  return getMarkParams();
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { maker, mark } = await params;
  const m = await getMark(maker, mark);
  if (!m) return { title: "Марка не найдена", robots: { index: false, follow: false } };
  // Тонкая марка: noindex, follow без canonical и og:url — как noindex-варианты каталога (§8).
  const indexable = isMarkIndexable(m);
  return pageMeta({
    path: indexable ? `/marki/${m.maker_slug}/${m.slug}` : null,
    title: markTitle(m),
    description: markDescription(m),
    ogType: "article",
    modifiedTime: m.updated_at,
    robots: indexable ? undefined : { index: false, follow: true },
  });
}

function Section({ id, title, text }: { id: string; title: string; text: string | null }) {
  if (!text?.trim()) return null;
  return (
    <section aria-labelledby={id} className="max-w-3xl">
      <h2 id={id} className="mb-4 text-2xl font-light tracking-tight">
        {title}
      </h2>
      <RichText text={text} />
    </section>
  );
}

export default async function MarkPage({ params }: { params: Params }) {
  const { maker, mark } = await params;
  const m = await getMark(maker, mark);
  if (!m) notFound();

  const [posts, factory, confusable, items] = await Promise.all([
    articlesForMark(m.maker_slug + "/" + m.slug),
    getFactoryReference(m.maker_slug),
    listConfusableMarks(m),
    listItemsWithMark(m.id),
  ]);
  const { prev, next } = neighbors(factory?.marks ?? [], m.slug);
  const editorial = factory && getBrandEditorial(factory.slug, factory.id);
  const hasHistory = factory?.has_brand_page || factory?.reference_body_ru?.trim() || editorial?.timeline.length || editorial?.contextualImage;
  const makerPath = `/marki/${m.maker_slug}`;
  const years = formatYears(m.year_from, m.year_to, { approximate: m.is_approximate, periodText: m.period_text });
  const imageLd = m.images.map(buildImageObjectJsonLd).filter((x) => x !== null);

  return (
    <article className="space-y-7 sm:space-y-10">
      <JsonLd data={buildMarkJsonLd(m)} />
      {imageLd.map((ld, i) => (
        <JsonLd key={i} data={ld} />
      ))}
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: m.maker_name_ru, url: `/marki/${m.maker_slug}` },
            { name: m.name_ru, url: `/marki/${m.maker_slug}/${m.slug}` },
          ]}
        />
        <KnowledgeNav active="marks" />
      </div>

      <header className="max-w-3xl">
        <p className="text-sm text-accent">
          <Link href={`/marki/${m.maker_slug}`} className="hover:text-ink">
            {m.maker_name_ru}
          </Link>
          {" · "}
          {years}
        </p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
          {m.name_ru}
        </h1>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-6">
          {m.images.length > 0 ? (
            <MarkGallery images={m.images} title={`${m.name_ru} — ${m.maker_name_ru}`} />
          ) : (
            <p className="flex aspect-square items-center justify-center bg-surface px-6 text-center text-sm text-muted">
              Фото марки готовится. Если у вас есть предмет с этой маркой, его фото поможет справочнику.
            </p>
          )}
        </div>
        <div className="min-w-0">
          <MarkFacts mark={m} />
          {factory && (
            <nav aria-label="О мануфактуре" className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
              <Link href={makerPath + "#brand-marks"} className="gallery-text-link">Все клейма по годам</Link>
              {hasHistory && <Link href={(factory?.has_brand_page ? `/maker/${m.maker_slug}` : makerPath) + "#brand-history"} className="gallery-text-link">История мануфактуры</Link>}
            </nav>
          )}
        </div>
      </div>

      <div id={ARTICLE_BODY_ID} className="space-y-7 empty:hidden sm:space-y-10">
        <Section id="look-title" title="Как выглядит" text={m.description_ru} />
        <Section id="dating-title" title="Как датировать" text={m.dating_ru} />

        {(m.confusions_ru?.trim() || confusable.length > 0) && (
          <section aria-labelledby="confusions-title" className="space-y-6">
            <div className="max-w-3xl">
              <h2 id="confusions-title" className="mb-4 text-2xl font-light tracking-tight">
                С чем путают
              </h2>
              {m.confusions_ru?.trim() && <RichText text={m.confusions_ru} />}
            </div>
            {confusable.length > 0 && (
              <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {confusable.map((c) => (
                  <MarkCard key={`${c.maker_slug}/${c.slug}`} mark={c} compact />
                ))}
              </div>
            )}
          </section>
        )}

        <Section id="fakes-title" title="Подделки" text={m.fakes_ru} />
        <Section id="notes-title" title="Примечания" text={m.notes_ru} />
      </div>

      {m.clues.length > 0 && (
        <section aria-labelledby="clues-title" className="max-w-3xl">
          <h2 id="clues-title" className="mb-4 text-2xl font-light tracking-tight">
            Датирующие надписи
          </h2>
          <ul className="space-y-2">
            {m.clues.map((c) => (
              <li key={c.slug} className="flex flex-wrap items-baseline gap-x-3">
                <Link href={`/marki/priznaki/${c.slug}`} className="text-ink link-underline hover:text-accent">
                  «{c.phrase}»
                </Link>
                <span className="text-sm text-faint">{formatYears(c.year_from, c.year_to)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ReadingLinks posts={posts} />

      {(prev || next) && (
        <nav aria-label="Другие марки фабрики" className="flex flex-col justify-between gap-4 border-y border-line py-5 text-sm [overflow-wrap:anywhere] min-[360px]:flex-row min-[360px]:gap-6 [&>a]:min-w-0">
          {prev ? (
            <Link href={`/marki/${m.maker_slug}/${prev.slug}`} className="link-underline">
              ← {prev.name_ru} <span className="text-faint">({formatYears(prev.year_from, prev.year_to)})</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/marki/${m.maker_slug}/${next.slug}`} className="text-right link-underline">
              {next.name_ru} <span className="text-faint">({formatYears(next.year_from, next.year_to)})</span> →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      {items.length > 0 && (
        <section aria-labelledby="items-title" className="catalog-section">
          <h2 id="items-title" className="mb-8 border-b border-line pb-4 text-2xl font-light tracking-tight">
            Предметы с этой маркой
          </h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      <SourcesList sources={m.sources} />

      <p className="flex flex-wrap items-center gap-3 text-xs text-faint">
        <ConfidenceBadge level={m.confidence} />
        {m.verified_at ? `Проверено: ${formatDateMsk(m.verified_at)}` : `Обновлено: ${formatDateMsk(m.updated_at)}`}
      </p>
    </article>
  );
}

