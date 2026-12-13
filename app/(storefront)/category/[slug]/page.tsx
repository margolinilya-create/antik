import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLandingItems } from "@/lib/queries/items";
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

  const { items, total } = await getLandingItems("category", slug);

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
      <div className="flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-medium tracking-tight">{term.name_ru}</h1>
        <span className="eyebrow">{formatItemCount(total)}</span>
      </div>
      {term.intro_ru && (
        <p className="max-w-3xl text-sm leading-relaxed text-muted">{term.intro_ru}</p>
      )}

      {items.length > 0 ? (
        <section>
          {/* Карточки — h3: без h2 над сеткой уровень заголовков перескакивал бы. */}
          <h2 className="sr-only">Предметы</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item, i) => (
              <ItemCard key={item.id} item={item} eager={i < 4} />
            ))}
          </div>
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
