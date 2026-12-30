import { ArrowRight, ChevronLeft, ChevronRight, Swords } from "lucide-react";
import { countryByCode } from "@/lib/reference/countries";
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
  const years = formatYears(m.year_from, m.year_to, { approximate: m.is_approximate, periodText: m.year_from || m.year_to ? null : m.period_text });
  const example = editorial?.contextualImage;
  const museum = example && example.markHref === makerPath + "/" + m.slug &&
    m.images.some(image => image.alt_ru?.includes("1974.356.488")) && example.caption.includes("1974.356.488")
    ? example : undefined;
  const position = factory?.marks.findIndex(entry => entry.slug === m.slug) ?? -1;
  const country = countryByCode(m.country_code);
  const imageLd = m.images.map(buildImageObjectJsonLd).filter((x) => x !== null);

  return (
    <article className="k-page k-mark-page">
      <JsonLd data={buildMarkJsonLd(m)} />
      {imageLd.map((ld, i) => (
        <JsonLd key={i} data={ld} />
      ))}
      <Breadcrumbs structuredOnly
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: m.maker_name_ru, url: `/marki/${m.maker_slug}` },
            { name: m.name_ru, url: `/marki/${m.maker_slug}/${m.slug}` },
          ]}
        />
      <KnowledgeNav active="marks" back={{ href: makerPath, label: m.maker_slug === "meissen" ? "Клейма Meissen" : "Клейма фабрики" }}>
        {factory && position >= 0 && factory.marks.length > 1 && (
          <span className="k-neighbors">
            {prev && <Link href={makerPath + "/" + prev.slug} aria-label="Предыдущее клеймо"><ChevronLeft size={17} /></Link>}
            {position + 1} / {factory.marks.length}
            {next && <Link href={makerPath + "/" + next.slug} aria-label="Следующее клеймо"><ChevronRight size={17} /></Link>}
          </span>
        )}
      </KnowledgeNav>
      <div className="k-specimen">
        <header>
          <div className="k-label">
            {m.motifs.includes("crossed_swords") && <Swords size={29} strokeWidth={1.2} aria-hidden />}
            <Link href={makerPath}>{m.maker_slug === "meissen" ? "Meissen" : m.maker_name_ru}</Link>
            {country && <Link href={"/marki/strana/" + country.slug}>· {country.name_ru}</Link>}
          </div>
          <h1>{m.name_ru}</h1>
          <p className="k-year">{years}</p>
        </header>
        <div className="k-images">
          {m.images.length ? (
            <MarkGallery key={m.id} images={m.images} title={m.name_ru + " — " + m.maker_name_ru} museum={museum} />
          ) : <p className="bg-surface p-8 text-muted">Фото клейма готовится.</p>}
        </div>
        <div className="k-data">
          {museum && <p className="k-lead">Мечи нарисованы от руки кобальтом под глазурью. Между клинками нет точки или звезды.</p>}
          <MarkFacts mark={m} />
          {factory && (
            <nav aria-label="О мануфактуре" className="k-actions">
              <Link href={makerPath + "#brand-marks"} className="gallery-primary">
                Клейма {museum ? "Meissen " : ""}по годам <ArrowRight size={19} aria-hidden />
              </Link>
              {hasHistory && <Link href={(factory.has_brand_page ? "/maker/" + m.maker_slug : makerPath) + "#brand-history"} className="gallery-text-link">История мануфактуры <ArrowRight size={18} aria-hidden /></Link>}
            </nav>
          )}
        </div>
      </div>
      <div className="k-reading">
        <nav className="k-contents" aria-label="На странице">
          <p className="k-label">На странице</p>
          {m.description_ru?.trim() && <a href="#look-title">Как выглядит</a>}
          {m.dating_ru?.trim() && <a href="#dating-title">Как датировать</a>}
          {(m.confusions_ru?.trim() || confusable.length > 0) && <a href="#confusions-title">С чем путают</a>}
          {m.fakes_ru?.trim() && <a href="#fakes-title">Подделки</a>}
          {m.notes_ru?.trim() && <a href="#notes-title">Примечания</a>}
        </nav>
      <div id={ARTICLE_BODY_ID} className="space-y-7 empty:hidden sm:space-y-10">
        <Section id="look-title" title="Как выглядит" text={m.description_ru} />
        {m.period_text && (m.year_from || m.year_to) && <p className="text-muted">{formatYears(m.year_from, m.year_to, { periodText: m.period_text, approximate: m.is_approximate })}</p>}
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
              <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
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

      <aside className="space-y-6">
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
      {factory && (
        <div className="k-contents">
          <p className="k-label">По теме</p>
          <Link href={makerPath}>{m.maker_name_ru}</Link>
          {country && <Link href={"/marki/strana/" + country.slug}>Клейма {country.adjective_gen} фарфора</Link>}
        </div>
      )}
      </aside>
      </div>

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

