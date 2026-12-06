import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { searchItems } from "@/lib/queries/items";
import { getTaxonomyTerm, getTaxonomySlugs } from "@/lib/queries/taxonomy";
import { ItemCard } from "@/components/catalog/ItemCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { RichText } from "@/components/content/RichText";
import { buildItemListJsonLd } from "@/lib/seo/jsonld";
import { formatItemCount } from "@/lib/format";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getTaxonomySlugs("eras");
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const term = await getTaxonomyTerm("eras", slug);
  if (!term) return { title: "Эпоха не найдена", robots: { index: false, follow: false } };
  return {
    title: term.seo_title
      ? { absolute: term.seo_title }
      : `Антиквариат эпохи «${term.name_ru}»`,
    description:
      term.seo_description ??
      `Антикварные предметы эпохи «${term.name_ru}» в наличии. Подбор и продажа с экспертизой.`,
    alternates: { canonical: `/era/${slug}` },
  };
}

export default async function EraPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const term = await getTaxonomyTerm("eras", slug);
  if (!term) notFound();

  const { items, total } = await searchItems({ era: slug, limit: 48 });

  return (
    <div className="space-y-5">
      {items.length > 0 && <JsonLd data={buildItemListJsonLd(items)} />}
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Каталог", url: "/catalog" },
          { name: term.name_ru, url: `/era/${slug}` },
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
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item, i) => (
            <ItemCard key={item.id} item={item} priority={i < 4} />
          ))}
        </div>
      ) : (
        <p className="border border-dashed border-line px-4 py-16 text-center text-sm text-muted">
          Для этой эпохи пока нет предметов.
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
