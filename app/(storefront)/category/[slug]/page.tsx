import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getLandingItems } from "@/lib/queries/items";
import { categoryBrands } from "@/lib/queries/makers";
import { getTaxonomyTerm, getTaxonomySlugs } from "@/lib/queries/taxonomy";
import { ItemCard } from "@/components/catalog/ItemCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { RichText } from "@/components/content/RichText";
import { buildItemListJsonLd } from "@/lib/seo/jsonld";
import { formatItemCount } from "@/lib/format";
import { landingMetadata } from "@/lib/seo/landing";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getTaxonomySlugs("categories");
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const term = await getTaxonomyTerm("categories", slug);
  if (!term) return { title: "Категория не найдена", robots: { index: false, follow: false } };
  const { total } = await getLandingItems("category", slug);
  return landingMetadata("category", slug, term, total);
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const term = await getTaxonomyTerm("categories", slug);
  if (!term) notFound();

  const { items, total, facets } = await getLandingItems("category", slug);
  const brands = await categoryBrands(facets.makers);
  const catalogHref = `/catalog?category=${encodeURIComponent(slug)}`;

  return (
    <div className="catalog-page space-y-5">
      {items.length > 0 && <JsonLd data={buildItemListJsonLd(items)} />}
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Каталог", url: "/catalog" },
          { name: term.name_ru, url: `/category/${slug}` },
        ]}
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="min-w-0 font-display text-3xl font-medium tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{term.name_ru}</h1>
        <span className="eyebrow shrink-0">{formatItemCount(total)}</span>
      </div>
      {term.intro_ru && (
        <p className="max-w-3xl text-sm leading-relaxed text-muted">{term.intro_ru}</p>
      )}
      {brands.length > 0 && (
        <nav aria-label="Производители в разделе" className="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm">
          <span className="text-muted">Производители</span>
          {brands.map((brand) => (
            <Link key={brand.slug} className="gallery-text-link" href={`/maker/${brand.slug}`}>
              {brand.name}
            </Link>
          ))}
        </nav>
      )}

      {items.length > 0 ? (
        <section>
          {/* Карточки — h3: без h2 над сеткой уровень заголовков перескакивал бы. */}
          <h2 className="sr-only">Предметы</h2>
          <div className="mb-6 flex justify-end">
            <Link href={catalogHref} className="gallery-text-link">
              Смотреть с фильтрами <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
            {items.map((item, i) => (
              <ItemCard key={item.id} item={item} eager={i < 4} />
            ))}
          </div>
          {total > items.length && (
            <div className="mt-8 flex justify-center">
              <Link href={catalogHref} className="gallery-text-link">
                Показать все {formatItemCount(total)} <span aria-hidden>→</span>
              </Link>
            </div>
          )}
        </section>
      ) : (
        <p className="border border-dashed border-line px-4 py-16 text-center text-sm text-muted">
          В этой категории пока нет предметов.
        </p>
      )}

      {term.body_ru && (
        <section className="mt-6 max-w-3xl border-t border-line pt-10">
          <RichText text={term.body_ru} />
        </section>
      )}
    </div>
  );
}

