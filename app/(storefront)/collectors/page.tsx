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
import { getMark } from "@/lib/queries/marks";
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
  const [{ items }, mark, terms, posts] = await Promise.all([
    searchItems({ maker: "meissen", limit: 12 }),
    getMark("meissen", "rannie-mechi-1722-1763"),
    listGlossaryTerms(),
    listJournalPosts(1000),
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
    <div className="space-y-10 sm:space-y-14">
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Главная", url: "/" }, { name: "Коллекционеру", url: COLLECTORS_PATH }])} />
      <header className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="eyebrow text-accent">Галерея антиквариата</p>
          <h1 className="mt-3 font-display text-[clamp(2rem,9vw,4.7rem)] leading-tight tracking-tight lg:text-[5.2vw] xl:text-7xl">Коллекционеру</h1>
          <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted sm:text-lg">Клейма фарфора, история мануфактур и словарь коллекционера.</p>
          <form action="/search" method="get" role="search" aria-label="Поиск для коллекционера" className="mt-6 flex items-center gap-2 border border-line pl-3 sm:gap-4">
            <Search aria-hidden="true" size={19} className="shrink-0 text-muted" />
            <input type="hidden" name="scope" value="knowledge" />
            <input type="search" name="q" maxLength={100} required aria-label="Бренд, клеймо, термин или статья"
              placeholder="Поиск по разделу" className="min-h-11 min-w-0 flex-1 text-base" />
            <button type="submit" className="min-h-12 bg-accent px-4 text-sm text-onaccent hover:bg-ink sm:px-8">Найти</button>
          </form>
          <Directory quick />
        </div>
        {item?.image ? (
          <Link href={`/item/${item.slug}`} className="min-w-0 text-center text-sm text-muted hover:text-accent [overflow-wrap:anywhere]">
            <Image src={imageUrl(item.image.storage_path, { width: 1200 })} width={600} height={440}
              sizes="(min-width:1024px) 540px, 90vw" loading="eager" fetchPriority="high"
              alt={item.image.alt_ru || item.title_ru} className="mb-3 h-56 w-full bg-white object-contain sm:h-80 lg:h-96" />
            {item.title_ru} ↗
          </Link>
        ) : object && (
          <figure className="text-center">
            <Image src={object.src} width={600} height={600} alt={object.alt} className="mx-auto h-56 w-auto object-contain sm:h-80" />
            <figcaption className="mt-2 text-xs text-muted"><a href={object.sourceUrl} className="inline-flex min-h-11 items-center underline">{object.caption}</a></figcaption>
          </figure>
        )}
      </header>
      <Directory />
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl sm:text-4xl">Что на клейме?</h2>
          <Link href="/marki" className="gallery-text-link">Определитель →</Link>
        </div>
        <MotifLinks />
      </section>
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
