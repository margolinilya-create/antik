import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getItemBySlug, getPublishedSlugs } from "@/lib/queries/items";
import { ConditionReport } from "@/components/item/ConditionReport";
import { itemSpecs } from "@/components/item/item-specs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArrowLeft } from "lucide-react";
import { openingImage } from "@/lib/queries/showcase";
import { displayImages, displayTitle, BOWL_SLUG } from "@/lib/format/collection";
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
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "@/lib/seo/jsonld";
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

  const [related, marks, imageId] = await Promise.all([
    listRelatedItems(item.category?.slug ?? null, item.slug, 4),
    listMarksForItem(item.id),
    openingImage(item.id),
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

  const properties = itemSpecs(item);
  const credits = properties.filter((s) => s.credit);
  const specs = properties.filter((s) => !s.credit);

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
    <article className="item-page space-y-9 sm:space-y-14">
      <JsonLd data={buildProductJsonLd(item)} />
      <JsonLd data={buildBreadcrumbJsonLd([
        { name: "Главная", url: "/" },
        { name: "Каталог", url: "/catalog" },
        ...(item.category ? [{ name: item.category.name_ru, url: `/category/${item.category.slug}` }] : []),
        { name: item.title_ru, url: `/item/${item.slug}` },
      ])} />
      <nav aria-label="Хлебные крошки" className="mb-1 flex min-h-12 items-center gap-3 text-sm text-muted sm:mb-3 sm:mt-4">
        <Link href="/catalog" className={`items-center gap-2 py-3 hover:text-accent ${item.category ? "hidden sm:flex" : "flex"}`}>
          <ArrowLeft size={17} aria-hidden /> Каталог
        </Link>
        {item.category && (
          <>
            <span aria-hidden className="hidden sm:inline">/</span>
            <Link href={`/category/${item.category.slug}`} className="flex items-center gap-2 py-3 hover:text-accent">
              <ArrowLeft size={17} aria-hidden className="sm:hidden" />
              <span className="sm:hidden">К разделу «{item.category.name_ru}»</span>
              <span className="hidden sm:inline">{item.category.name_ru}</span>
            </Link>
          </>
        )}
      </nav>

      <div className="grid items-start gap-3 md:grid-cols-[1.18fr_1fr] md:gap-[5%] lg:gap-[6.5%]">
        <Gallery key={item.id} images={displayImages(item, imageId)} title={item.title_ru} />
        <div className="min-w-0 md:pt-3">
          <div className="flex min-h-8 items-center justify-between gap-3">
            <p className="object-credit">
              {credits.map((s) => <span key={s.label}><span className="sr-only">{s.label} </span>{s.value}</span>)}
            </p>
            <FavoriteButton item={row} variant="inline" />
          </div>
          <h1 className="mt-1 font-display text-[clamp(1.8rem,8vw,2.1rem)] leading-[1.1] text-accent md:mt-3 md:text-[clamp(2rem,3.5vw,3.125rem)]">
            {displayTitle(item)}
          </h1>
          {item.subtitle_ru && <p className="mt-3 text-muted">{item.subtitle_ru}</p>}
          {item.slug === BOWL_SLUG && !item.subtitle_ru && (
            <p className="mt-5 hidden text-base leading-relaxed text-muted md:block lg:text-lg">
              Рельеф из маргариток покрывает всю поверхность чаши.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line py-3 md:mt-6 md:py-4">
            <span className="font-display text-2xl font-medium text-ink lg:text-[1.7rem]">
              {formatPrice(item.price, item.currency, item.price_on_request)}
            </span>
            {item.status === "in_stock" ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink sm:text-sm">
                <span className="size-1.5 rounded-full bg-[#3c6656]" aria-hidden /> В наличии<span className="sr-only">, единственный экземпляр</span>
              </span>
            ) : (
              <span className="border border-line px-2.5 py-1 text-xs font-medium uppercase tracking-[0.06em] text-accent">
                {statusLabel[item.status]}
              </span>
            )}
          </div>

          {/* CTA hierarchy: one solid primary, secondary actions as quiet links. */}
          <div id={ITEM_CTA_ID} className="scroll-mt-28 space-y-2">
            <BuyButton status={item.status} item={cartItem} />
            {item.status === "in_stock" && (
              <p className="text-[0.8125rem] leading-normal text-muted sm:text-sm">Оставьте контакт для ответа галереи. Онлайн-оплата не требуется.</p>
            )}
            {item.status !== "sold" && (
              // Links sit side by side; an opened form takes the full row.
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:justify-start lg:gap-x-6">
                <MakeOffer slug={item.slug} />
                <RequestMedia slug={item.slug} />
              </div>
            )}
            {item.status !== "sold" && (
              <MessengerButtons title={item.title_ru} path={`/item/${item.slug}`} />
            )}
          </div>

          {specs.length > 0 && (
            <dl className="mt-3 divide-y divide-line border-y border-line text-sm sm:mt-5 sm:text-base">
              {specs.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 py-3 sm:py-4">
                  <dt className="text-muted">
                    {s.label}
                  </dt>
                  <dd className="min-w-0 text-right font-medium text-ink [overflow-wrap:anywhere]">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-6 space-y-5">
            <TrustBadges />
            <ShareButtons url={new URL(`/item/${item.slug}`, site.url).href} title={item.title_ru} />
          </div>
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

