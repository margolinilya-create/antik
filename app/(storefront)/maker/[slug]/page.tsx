import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { getMakerBySlug, getBrandSlugs } from "@/lib/queries/makers";
import { getLandingItems } from "@/lib/queries/items";
import { getFactoryReference } from "@/lib/queries/marks";
import { ItemCard } from "@/components/catalog/ItemCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBrandJsonLd } from "@/lib/seo/jsonld";
import { landingMetadata } from "@/lib/seo/landing";
import { formatItemCount } from "@/lib/format";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getBrandSlugs();
  return slugs.map((slug) => ({ slug }));
}

/**
 * Справочная фабрика без предметов галереи (`show_in_store = false`): коммерческой страницы нет.
 * Опубликован справочник — 308 на /marki/<slug>; нет — 404, а не переадресация на 404.
 */
async function leaveStore(slug: string): Promise<never> {
  if (await getFactoryReference(slug)) permanentRedirect(`/marki/${slug}`);
  notFound();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const maker = await getMakerBySlug(slug);
  if (!maker) return { title: "Бренд не найден", robots: { index: false, follow: false } };
  if (!maker.show_in_store) await leaveStore(slug);
  const { total } = await getLandingItems("maker", slug);
  return landingMetadata("maker", slug, maker, total);
}

export default async function MakerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const maker = await getMakerBySlug(slug);
  if (!maker) notFound();
  if (!maker.show_in_store) await leaveStore(slug);

  const [{ items, total }, reference] = await Promise.all([
    getLandingItems("maker", slug),
    getFactoryReference(slug),
  ]);
  const meta = [maker.country, maker.founded && `Основан: ${maker.founded}`]
    .filter(Boolean)
    .join(" · ");
  const catalogHref = `/catalog?maker=${encodeURIComponent(slug)}`;

  return (
    <div className="catalog-page space-y-16">
      <JsonLd data={buildBrandJsonLd(maker)} />
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Бренды", url: "/brands" },
          { name: maker.name_ru, url: `/maker/${slug}` },
        ]}
      />

      {/* Brand hero */}
      <header className="max-w-3xl">
        <p className="eyebrow text-accent">Бренд · мануфактура</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-6xl">
          {maker.name_ru}
        </h1>
        {meta && (
          <p className="mt-4 text-xs leading-5 uppercase tracking-[0.06em] text-faint">
            {meta}
          </p>
        )}
        {maker.tagline_ru && (
          <p className="mt-6 text-lg font-light leading-relaxed text-muted">
            {maker.tagline_ru}
          </p>
        )}
      </header>

      {/* Brand story */}
      {maker.bio_ru && (
        <section className="max-w-3xl">
          <div className="gold-rule mb-6 w-16" />
          <div className="whitespace-pre-line text-[0.95rem] leading-[1.8] text-ink/85">
            {maker.bio_ru}
          </div>
        </section>
      )}

      {reference && (
        <section aria-labelledby="reference-title" className="max-w-3xl border-l-2 border-accent/60 pl-5">
          <h2 id="reference-title" className="font-display text-xl font-medium leading-snug tracking-tight">
            Марки и клейма {maker.name_ru}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {reference.marks.length > 0
              ? `В справочнике — марки фабрики с годами использования и признаками датировки (${reference.marks.length}).`
              : "История фабрики и её марки — в справочнике."}
          </p>
          <Link href={`/marki/${slug}`} className="gallery-text-link mt-3">
            Открыть справочник марок →
          </Link>
        </section>
      )}

      {/* Items by this maker */}
      <section>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-line pb-4">
          <h2 className="min-w-0 font-display text-2xl font-medium tracking-tight">
            Предметы бренда
          </h2>
          <span className="eyebrow shrink-0">{formatItemCount(total)}</span>
        </div>
        {items.length > 0 ? (
          <>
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
          </>
        ) : (
          <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
            В каталоге пока нет предметов, связанных с этой мануфактурой.{" "}
            <Link href="/catalog" className="text-accent link-underline pb-0.5">
              Смотреть весь каталог
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}

