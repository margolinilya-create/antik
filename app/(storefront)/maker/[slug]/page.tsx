import { ArrowRight } from "lucide-react";
import { BrandImage } from "@/components/brands/BrandImage";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { hasReviewedHistory, historyMetadata } from "@/lib/seo/history";
import { pageMeta } from "@/lib/seo/meta";
import { getMakerBySlug, getBrandSlugs } from "@/lib/queries/makers";
import { getLandingItems } from "@/lib/queries/items";
import { getFactoryReference } from "@/lib/queries/marks";
import { getRelatedKnowledge } from "@/lib/queries/knowledge";
import { getBrandIdentity } from "@/lib/knowledge/identity";
import { resolveEditorialMarkHref, getBrandEditorial } from "@/lib/knowledge/editorial";
import { ItemCard } from "@/components/catalog/ItemCard";
import { MarkCard } from "@/components/reference/MarkCard";
import { SourcesList } from "@/components/reference/SourcesList";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { BrandSectionNav, type BrandSectionLink } from "@/components/brands/BrandSectionNav";
import { BrandHistory } from "@/components/brands/BrandHistory";
import { BrandIdentity } from "@/components/brands/BrandIdentity";
import { BrandRelated } from "@/components/brands/BrandRelated";
import { BrandSource } from "@/components/brands/BrandSource";
import { buildBrandJsonLd, buildItemListJsonLd } from "@/lib/seo/jsonld";
import { landingMetadata } from "@/lib/seo/landing";
import { formatItemCount } from "@/lib/format";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getBrandSlugs()).map((slug) => ({ slug }));
}

/** Preserve the existing published-reference redirect for reference-only factories. */
async function leaveStore(slug: string): Promise<never> {
  if (await getFactoryReference(slug)) permanentRedirect("/marki/" + slug);
  notFound();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const maker = await getMakerBySlug(slug);
  if (!maker) return { title: "Бренд не найден", robots: { index: false, follow: false } };
  if (!maker.show_in_store) await leaveStore(slug);
  const { total } = await getLandingItems("maker", slug);
  if (!total && hasReviewedHistory(maker.id)) {
    const history = historyMetadata(await getFactoryReference(slug));
    if (history) return pageMeta({ path: "/maker/" + slug, ...history });
  }
  return landingMetadata("maker", slug, maker, total);
}

export default async function MakerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const maker = await getMakerBySlug(slug);
  if (!maker) notFound();
  if (!maker.show_in_store) await leaveStore(slug);

  const [{ items, total }, reference, related] = await Promise.all([
    getLandingItems("maker", slug),
    getFactoryReference(slug),
    getRelatedKnowledge({ makerSlug: slug, makerId: maker.id, text: [maker.name_ru, maker.tagline_ru, maker.bio_ru].filter(Boolean).join(" ") }),
  ]);
  // Curated historical content follows the same publication gate as the reference history.
  const editorial = reference ? getBrandEditorial(slug, maker.id) : null;
  const identity = getBrandIdentity(slug, reference?.marks, maker.id);
  const historyBody = reference?.reference_body_ru?.trim() || maker.bio_ru;
  const hasHistory = Boolean(historyBody?.trim() || editorial?.timeline.length || editorial?.contextualImage);
  const hasSigns = Boolean(identity || editorial?.symbolHistory);
  const hasMarks = Boolean(reference?.marks.length);
  const hasRelated = related.terms.length > 0 || related.posts.length > 0;
  const sections: BrandSectionLink[] = [
    ...(hasHistory ? [{ id: "brand-history", label: "История" }] : []),
    ...(hasSigns ? [{ id: "brand-signs", label: "Знаки" }] : []),
    ...(hasMarks ? [{ id: "brand-marks", label: "Клейма" }] : []),
    ...(hasRelated ? [{ id: "brand-related", label: "По теме" }] : []),
    ...(items.length > 0 ? [{ id: "brand-items", label: "Предметы" }] : []),
  ];
  const example = editorial?.contextualImage;
  const exampleHref = resolveEditorialMarkHref(example?.markHref, reference?.marks ?? []);
  const original = maker.name_en || reference?.name_original;
  const catalogHref = "/catalog?maker=" + encodeURIComponent(slug);

  return (
    <div className="k-page k-maker-page">
      <JsonLd data={buildBrandJsonLd(maker)} />
      {items.length > 0 && <JsonLd data={buildItemListJsonLd(items)} />}
      <Breadcrumbs structuredOnly crumbs={[
          { name: "Главная", url: "/" },
          { name: "Коллекционеру", url: "/collectors" },
          { name: "Бренды", url: "/brands" },
          { name: maker.name_ru, url: "/maker/" + slug },
        ]} />
      <KnowledgeNav active="brands" back={{ href: "/brands", label: "Мануфактуры" }} />
      <div className={example ? "k-profile" : "max-w-4xl"}>
        <header>
          <p className="k-label">{[maker.country, reference?.city, maker.founded].filter(Boolean).join(" · ")}</p>
          <h1>{maker.name_ru}</h1>
          {original && original.toLowerCase() !== maker.name_ru.toLowerCase() && <p className="k-year">{original}</p>}
          {(editorial?.intro || maker.tagline_ru) && <p className="k-lead">{editorial?.intro || maker.tagline_ru}</p>}
          {reference && hasMarks && (
            <div className="k-actions">
              <Link href={"/marki/" + reference.slug} className="gallery-primary">Клейма по годам <ArrowRight size={19} aria-hidden /></Link>
              {exampleHref && <Link className="gallery-text-link" href={exampleHref}>Клеймо на предмете <ArrowRight size={18} aria-hidden /></Link>}
            </div>
          )}
        </header>
        {example && <BrandImage image={example} title={example.title} kindLabel="Музейная иллюстрация" mediaClassName="k-portrait" />}
      </div>
      <BrandHistory body={historyBody} editorial={editorial} marks={reference?.marks} exampleInHeader={!!example} />
      <BrandSectionNav sections={sections} />
      <BrandIdentity identity={identity} symbolHistory={editorial?.symbolHistory} />

      {reference && hasMarks && (
        <section id="brand-marks" aria-labelledby="brand-marks-title" className="scroll-mt-32 space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <h2 id="brand-marks-title" className="font-display text-3xl font-medium tracking-tight sm:text-4xl">Клейма мануфактуры</h2>
            <Link href={`/marki/${reference.slug}#brand-marks`} className="gallery-text-link">Все клейма по годам</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
            {reference.marks.slice(0, 4).map((mark) => <MarkCard key={mark.slug} mark={mark} />)}
          </div>
        </section>
      )}
      {reference && !hasMarks && (
        <p><Link href={"/marki/" + slug} className="gallery-text-link">История и источники в справочнике мануфактур</Link></p>
      )}

      <BrandRelated terms={related.terms} posts={related.posts} />

      {items.length > 0 && (
        <section id="brand-items" aria-labelledby="brand-items-title" className="catalog-section scroll-mt-32">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line pb-4">
            <h2 id="brand-items-title" className="font-display text-3xl font-medium tracking-tight">Предметы в галерее</h2>
            <span className="text-sm text-muted">{formatItemCount(total)}</span>
          </div>
          <div className="mb-6 flex justify-end"><Link href={catalogHref} className="gallery-text-link">Смотреть с фильтрами</Link></div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
            {items.map((item) => <ItemCard key={item.id} item={item} />)}
          </div>
          {total > items.length && (
            <div className="mt-8 flex justify-center"><Link href={catalogHref} className="gallery-text-link">Показать все {formatItemCount(total)}</Link></div>
          )}
        </section>
      )}
      {reference && <SourcesList sources={reference.sources} />}
      {!!editorial?.sources.length && (
        <details className="border-y border-line py-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm leading-7">Источники истории и иллюстраций</summary>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {editorial.sources.map((source) => <li key={source.url}><BrandSource href={source.url} label={source.title} /></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
