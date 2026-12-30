import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { Directory } from "@/components/knowledge/Directory";
import { Feature, featuredStory } from "@/components/journal/Feature";
import { MotifLinks } from "@/components/reference/MotifLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import { COLLECTORS_PATH } from "@/lib/knowledge/navigation";
import { getBrandEditorial } from "@/lib/knowledge/editorial";
import { brandTopicSlugs } from "@/lib/knowledge/topics";
import { getMark, getMarkFacets } from "@/lib/queries/marks";
import { searchItems } from "@/lib/queries/items";
import { listGlossaryTerms } from "@/lib/queries/glossary";
import { listJournalPosts } from "@/lib/queries/content";
import { imageUrl } from "@/lib/supabase/storage";
import { pageMeta } from "@/lib/seo/meta";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  path: COLLECTORS_PATH,
  title: "Коллекционеру — бренды, клейма, словарь и журнал",
  description: "Истории мануфактур, определитель клейм, словарь материалов и техник, статьи об антиквариате.",
});

export default async function CollectorsPage() {
  const [{ items }, mark, terms, posts, facets] = await Promise.all([
    searchItems({ maker: "meissen", limit: 12 }),
    getMark("meissen", "rannie-mechi-1722-1763"),
    listGlossaryTerms(),
    listJournalPosts(1000),
    getMarkFacets(),
  ]);
  const item = items.find(i => i.image && /трясогузки/i.test(i.title_ru)) ?? items.find(i => i.image);
  const object = getBrandEditorial("meissen")?.contextualImage;
  // This mark also has photographs from other collections. Only pair the same accession.
  const detail = mark?.images.find(photo => photo.alt_ru?.includes("1974.356.488"));
  const lead = featuredStory(posts);
  const guides = posts.filter(p => p !== lead).slice(0, 3);
  const preferred = brandTopicSlugs("meissen").terms;
  const selected = preferred.map(slug => terms.find(t => t.slug === slug)).filter(t => t !== undefined);
  const glossary = [...selected, ...terms.filter(t => !preferred.includes(t.slug))].slice(0, 3);

  return (
    <div className="-mt-5 space-y-5 sm:mt-0 sm:space-y-14">
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Главная", url: "/" }, { name: "Коллекционеру", url: COLLECTORS_PATH }])} />
      <header className="grid grid-cols-[1fr_auto] items-center gap-x-1 gap-y-4 sm:grid-cols-1 sm:gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div className="max-sm:contents">
          <div className="sm:contents">
            <p className="eyebrow text-accent max-sm:text-[clamp(9px,2.8vw,11px)]!">Галерея антиквариата</p>
            <h1 className="mt-2 font-display max-sm:text-[min(8.15vw,39px)] max-sm:leading-[1.1] sm:mt-3 text-[clamp(2rem,9vw,4.7rem)] leading-tight tracking-tight lg:text-[5.2vw] xl:text-7xl">Коллекционеру</h1>
            <p className="mt-2 max-w-md text-pretty text-sm leading-snug text-muted sm:mt-4 sm:text-lg sm:leading-relaxed">Клейма фарфора, история мануфактур и словарь<span className="max-sm:hidden"> коллекционера</span>.</p>
          </div>
          <form action="/search" method="get" role="search" aria-label="Поиск для коллекционера" className="max-sm:col-span-2 sm:mt-6 flex items-center gap-2 border border-line pl-3 sm:gap-4">
            <Search aria-hidden="true" size={19} className="shrink-0 text-muted" />
            <input type="hidden" name="scope" value="knowledge" />
            <input type="search" name="q" maxLength={100} required aria-label="Бренд, клеймо, термин или статья"
              placeholder="Поиск по разделу" className="min-h-11 min-w-0 flex-1 text-base" />
            <button type="submit" className="min-h-12 bg-accent px-4 text-sm text-onaccent hover:bg-ink sm:px-8">Найти</button>
          </form>
          <Directory quick />
        </div>
        {item?.image ? (
          <Link href={`/item/${item.slug}`} className="max-sm:col-start-2 max-sm:row-start-1 max-sm:w-[min(29vw,140px)] min-w-0 text-center text-sm text-muted hover:text-accent [overflow-wrap:anywhere]">
            <Image src={imageUrl(item.image.storage_path, { width: 1200 })} width={600} height={440}
              sizes="(min-width:1024px) 540px, (min-width:640px) 90vw, 29vw" loading="eager" fetchPriority="high"
              alt={item.image.alt_ru || item.title_ru} className="sm:mb-3 h-auto w-full max-sm:aspect-[1/1.05] bg-white object-contain sm:h-80 lg:h-96" />
            <span className="max-sm:hidden">{item.title_ru} ↗</span>
          </Link>
        ) : object && (
          <figure className="text-center max-sm:col-start-2 max-sm:row-start-1 max-sm:w-[min(29vw,140px)]">
            <Image src={object.src} width={600} height={600} alt={object.alt} className="mx-auto h-auto w-full object-contain sm:h-80 sm:w-auto" />
            <figcaption className="sm:mt-2 text-xs text-muted"><a href={object.sourceUrl} className="inline-flex min-h-11 items-center underline">
              <span className="sm:hidden">The Met · CC0</span>
              <span className="max-sm:hidden">{object.caption}</span>
            </a></figcaption>
          </figure>
        )}
      </header>
      <Directory />
      {facets.motif.size > 0 && <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl sm:text-4xl">Что на клейме?</h2>
          <Link href="/marki" className="gallery-text-link">Определитель →</Link>
        </div>
        <MotifLinks counts={facets.motif} />
      </section>}
      {object && mark && detail && (
        <section className="grid grid-cols-[1.4fr_1fr] items-center gap-5 bg-surface p-5 lg:grid-cols-[1.4fr_0.85fr_1.5fr] lg:gap-12 lg:p-10">
          <Image src={object.src} alt={object.alt} width={600} height={600} sizes="(min-width:1024px) 400px, 50vw" className="w-full object-contain" />
          <Image src={imageUrl(detail.storage_path, { width: 500 })} alt={detail.alt_ru || mark.name_ru} width={400} height={400} className="aspect-square w-full object-contain" />
          <div className="col-span-2 lg:col-span-1">
            <p className="eyebrow text-accent">Мейсен · Германия</p>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl">Как читать клеймо</h2>
            <p className="my-4 leading-relaxed text-muted">На донце сосуда в форме персика видны синие скрещённые мечи. Сравните их с более поздними марками Мейсена.</p>
            <Link href={`/marki/${mark.maker_slug}/${mark.slug}`} className="gallery-text-link">Рассмотреть клеймо →</Link>
            <p className="mt-5 text-xs leading-relaxed text-muted"><a className="underline" href={object.sourceUrl}>{object.caption}</a> {detail.author} {detail.license}</p>
          </div>
        </section>
      )}
      {(glossary.length > 0 || guides.length > 0) && (
        <div className="grid gap-10 md:grid-cols-2 lg:gap-20">
          {[
            { title: "Словарь", href: "/slovar", rows: glossary.map(t => ({ slug: t.slug, name: t.term_ru, text: t.short_def_ru })) },
            { title: "Из журнала", href: "/journal", rows: guides.map(p => ({ slug: p.slug, name: p.title_ru, text: p.excerpt_ru })) },
          ].map(({ title, href, rows }) => rows.length > 0 && (
            <section key={href}>
              <h2 className="mb-6 font-display text-3xl"><Link href={href}>{title} →</Link></h2>
              {rows.map(row => (
                <Link key={row.slug} href={href + "/" + row.slug} className="block border-t border-line py-5 hover:text-accent">
                  <h3 className="font-display text-xl">{row.name}</h3>
                  {row.text && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{row.text}</p>}
                </Link>
              ))}
            </section>
          ))}
        </div>
      )}
      {lead && <Feature post={lead} />}
    </div>
  );
}
