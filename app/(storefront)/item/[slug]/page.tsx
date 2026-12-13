import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getItemBySlug, getPublishedSlugs } from "@/lib/queries/items";
import { ConditionReport } from "@/components/item/ConditionReport";
import { itemSpecs } from "@/components/item/item-specs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Gallery } from "@/components/item/Gallery";
import { BuyButton } from "@/components/item/BuyButton";
import { StickyItemCta } from "@/components/item/StickyItemCta";
import { ITEM_CTA_ID } from "@/components/item/anchors";
import type { CartItem } from "@/lib/cart/store";
import { MakeOffer } from "@/components/item/MakeOffer";
import { ShareButtons } from "@/components/item/ShareButtons";
import { site } from "@/lib/site";
import { MessengerButtons } from "@/components/item/MessengerButtons";
import { RequestMedia } from "@/components/item/RequestMedia";
import { FavoriteButton } from "@/components/item/FavoriteButton";
import { RelatedItems } from "@/components/item/RelatedItems";
import { RecentlyViewed } from "@/components/item/RecentlyViewed";
import { TrustBadges } from "@/components/marketing/TrustBadges";
import { imageUrl } from "@/lib/supabase/storage";
import { listRelatedItems } from "@/lib/queries/content";
import { listMarksForItem } from "@/lib/queries/marks";
import { MarkCard } from "@/components/reference/MarkCard";
import { buildProductJsonLd } from "@/lib/seo/jsonld";
import { itemMetaDescription, itemMetaTitle } from "@/lib/seo/item-meta";
import type { ItemListRow } from "@/types/database";
import { formatPrice, statusLabel } from "@/lib/format";

// Pre-render published items + ISR; on-demand revalidate on DB change.
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getPublishedSlugs();
  return slugs.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) return { title: "Предмет не найден", robots: { index: false, follow: false } };

  // Бренд допишет шаблон layout («%s — RELIQUA»); один текст — для поиска, OG и Twitter (§8).
  const title = itemMetaTitle(item);
  const description = itemMetaDescription(item);

  return {
    // Картинка OG — файл сегмента (opengraph-image.tsx), поэтому ogImage: "segment".
    ...pageMeta({ path: `/item/${item.slug}`, title, description, ogImage: "segment" }),
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) notFound();

  const [related, marks] = await Promise.all([
    listRelatedItems(item.category?.slug ?? null, item.slug, 4),
    listMarksForItem(item.id),
  ]);

  // Compact list-row view of this item for favorites / recently-viewed.
  const row: ItemListRow = {
    id: item.id,
    slug: item.slug,
    title_ru: item.title_ru,
    subtitle_ru: item.subtitle_ru,
    price: item.price,
    currency: item.currency,
    price_on_request: item.price_on_request,
    status: item.status,
    category: item.category?.name_ru ?? null,
    era: item.era?.name_ru ?? null,
    maker: item.maker?.name_ru ?? null,
    image: item.images[0]
      ? {
          storage_path: item.images[0].storage_path,
          alt_ru: item.images[0].alt_ru,
          width: item.images[0].width,
          height: item.images[0].height,
          blurhash: item.images[0].blurhash,
        }
      : null,
  };

  const specs = itemSpecs(item);

  const cartItem: CartItem = {
    slug: item.slug,
    title: item.title_ru,
    price: item.price,
    currency: item.currency,
    price_on_request: item.price_on_request,
    image: item.images[0] ? imageUrl(item.images[0].storage_path, { width: 200 }) : null,
  };

  return (
    <>
    <article className="catalog-page space-y-9 sm:space-y-14">
      <JsonLd data={buildProductJsonLd(item)} />
      <Breadcrumbs
        crumbs={[
          { name: "Главная", url: "/" },
          { name: "Каталог", url: "/catalog" },
          ...(item.category
            ? [{ name: item.category.name_ru, url: `/category/${item.category.slug}` }]
            : []),
          { name: item.title_ru, url: `/item/${item.slug}` },
        ]}
      />

      <div className="grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-16">
        <Gallery images={item.images} title={item.title_ru} />

        <div className="min-w-0 space-y-5 md:pt-4">
          <div>
            {item.category && (
              <p className="eyebrow mb-3 text-accent">
                <Link href={`/category/${item.category.slug}`} className="transition-colors hover:text-accent-soft">
                  {item.category.name_ru}
                </Link>
              </p>
            )}
            <h1 className="font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              {item.title_ru}
            </h1>
            {(item.maker || item.era || item.year_made_text) && (
              <p className="mt-3 text-sm leading-relaxed text-accent">{[item.maker?.name_ru, item.year_made_text || item.era?.name_ru].filter(Boolean).join(" · ")}</p>
            )}
            {item.subtitle_ru && (
              <p className="mt-3 text-muted">{item.subtitle_ru}</p>
            )}
            {item.status === "in_stock" && (
              <p className="mt-4 inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.14em] text-accent">
                <span aria-hidden>✦</span> Единственный экземпляр
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-4 sm:py-5">
            <span className="font-display text-2xl font-medium tracking-wide text-ink">
              {formatPrice(item.price, item.currency, item.price_on_request)}
            </span>
            {item.status === "in_stock" ? (
              <span className="inline-flex items-center gap-1.5 text-[0.65rem] font-medium uppercase tracking-[0.16em] text-muted">
                <span className="size-1.5 rounded-full bg-green-700" aria-hidden /> В наличии
              </span>
            ) : (
              <span className="border border-line px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-[0.16em] text-accent">
                {statusLabel[item.status]}
              </span>
            )}
          </div>

          {/* CTA hierarchy: one solid primary, secondary actions as quiet links. */}
          <div id={ITEM_CTA_ID} className="scroll-mt-28 space-y-4">
            <BuyButton status={item.status} item={cartItem} />
            {item.status === "in_stock" && (
              <p className="text-sm leading-relaxed text-muted">Оставьте заявку, чтобы согласовать стоимость и детали приобретения. Онлайн-оплата не требуется.</p>
            )}
            {item.status !== "sold" && (
              // Links sit side by side; an opened form takes the full row.
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <MakeOffer slug={item.slug} />
                <RequestMedia slug={item.slug} />
              </div>
            )}
            {item.status !== "sold" && (
              <MessengerButtons title={item.title_ru} path={`/item/${item.slug}`} />
            )}
            <FavoriteButton item={row} variant="full" />
          </div>

          <TrustBadges />

          {specs.length > 0 && (
            <dl className="divide-y divide-line border border-line bg-surface text-sm">
              {specs.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-[0.7rem] uppercase tracking-[0.1em] text-muted">
                    {s.label}
                  </dt>
                  <dd className="text-right font-medium text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <ShareButtons url={new URL(`/item/${item.slug}`, site.url).href} title={item.title_ru} />
        </div>
      </div>

      {item.description_ru && (
        <section className="max-w-3xl border-t border-line pt-7 sm:pt-9">
          <h2 className="mb-3 font-display text-2xl font-medium tracking-tight">Описание</h2>
          <div className="gold-rule mb-4 w-16" />
          <p className="whitespace-pre-line leading-relaxed text-ink/80">
            {item.description_ru}
          </p>
        </section>
      )}

      <ConditionReport grade={item.condition} note={item.condition_note_ru} status={item.status} />

      {marks.length > 0 && (
        <section aria-labelledby="item-mark-title" className="max-w-3xl">
          <h2 id="item-mark-title" className="mb-3 font-display text-xl font-medium tracking-tight">
            Клеймо
          </h2>
          <div className="gold-rule mb-4 w-16" />
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            {marks.map((m) => (
              <MarkCard key={`${m.maker_slug}/${m.slug}`} mark={m} compact />
            ))}
          </div>
        </section>
      )}

      {item.provenance_ru && (
        <section className="max-w-3xl">
          <h2 className="mb-3 font-display text-xl font-medium tracking-tight">Провенанс</h2>
          <div className="gold-rule mb-4 w-16" />
          <p className="leading-relaxed text-ink/80">{item.provenance_ru}</p>
        </section>
      )}

      <RelatedItems items={related} />
      <RecentlyViewed current={row} />
    </article>
    <StickyItemCta item={cartItem} status={item.status} />
    </>
  );
}
