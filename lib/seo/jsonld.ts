import { env } from "@/lib/env";
import { publicImageUrl } from "@/lib/supabase/storage";
import { site } from "@/lib/site";
import { messengerLinks } from "@/lib/messengers";
import type { ItemDetail, ItemStatus } from "@/types/database";

/** Map our status to a schema.org availability URL. */
function availability(status: ItemStatus): string {
  switch (status) {
    case "in_stock":
      return "https://schema.org/InStock";
    case "reserved":
      // A unique antique on hold is unavailable for purchase, not a pre-order.
      return "https://schema.org/OutOfStock";
    case "sold":
      return "https://schema.org/SoldOut";
    default:
      return "https://schema.org/OutOfStock";
  }
}

/** Product + Offer JSON-LD for a unique antique item. */
export function buildProductJsonLd(item: ItemDetail) {
  const url = `${env.siteUrl}/item/${item.slug}`;
  const hasPrice = !item.price_on_request && item.price != null;

  // Google requires `price` (or priceSpecification) on an Offer. For
  // "цена по запросу" items we omit the Offer entirely rather than emit an
  // invalid price-less Offer — the Product stays valid, just without a price.
  const offers = hasPrice
    ? {
        "@type": "Offer",
        url,
        price: item.price,
        priceCurrency: item.currency,
        availability: availability(item.status),
        itemCondition:
          item.condition === "restored"
            ? "https://schema.org/RefurbishedCondition"
            : "https://schema.org/UsedCondition",
      }
    : undefined;

  // Фото — с домена сайта (/media): Storage отвечает X-Robots-Tag: none.
  const images = item.images
    .map((img) => publicImageUrl(img.storage_path, 1200))
    .filter((u): u is string => u !== null);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.title_ru,
    description: item.seo_description ?? item.subtitle_ru ?? item.description_ru ?? "",
    ...(images.length > 0 ? { image: images } : {}),
    sku: item.id,
    category: item.category?.name_ru,
    material: item.materials.map((m) => m.name_ru).join(", ") || undefined,
    ...(item.maker
      ? { brand: { "@type": "Brand", name: item.maker.name_ru } }
      : {}),
    ...(item.year_made_text ? { releaseDate: item.year_made_text } : {}),
    ...(offers ? { offers } : {}),
  };
}

export function buildBreadcrumbJsonLd(
  crumbs: { name: string; url: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${env.siteUrl}${c.url}`,
    })),
  };
}

export function buildBrandJsonLd(maker: {
  slug: string;
  name_ru: string;
  name_en: string | null;
  country: string | null;
  founded: string | null;
  bio_ru: string | null;
  seo_description: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Brand",
    name: maker.name_ru,
    alternateName: maker.name_en ?? undefined,
    url: `${env.siteUrl}/maker/${maker.slug}`,
    description: maker.seo_description ?? maker.bio_ru ?? undefined,
    foundingDate: maker.founded ?? undefined,
    ...(maker.country ? { areaServed: maker.country } : {}),
  };
}

/** Минимум опубликованных проверенных отзывов для aggregateRating. */
export const MIN_REVIEWS_FOR_RATING = 5;

export function buildOrganizationJsonLd(rating?: {
  ratingValue: number;
  reviewCount: number;
}) {
  return {
    "@context": "https://schema.org",
    // RELIQUA — галерея-витрина, а не магазин (CLAUDE.md §2.6).
    "@type": "ArtGallery",
    "@id": `${site.url}/#gallery`,
    name: site.legalName,
    alternateName: site.name,
    url: site.url,
    image: `${site.url}/opengraph-image`,
    description: site.tagline,
    ...(site.phone ? { telephone: site.phone } : {}),
    ...(site.email ? { email: site.email } : {}),
    // priceRange не указываем: все цены «по запросу», уровень цен не подтверждён (§2.4).
    ...(site.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: site.address.street,
            addressLocality: site.address.city,
            postalCode: site.address.postalCode,
            addressCountry: site.address.country,
          },
        }
      : {}),
    ...(site.phone || site.email
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            ...(site.phone ? { telephone: site.phone } : {}),
            ...(site.email ? { email: site.email } : {}),
            contactType: "sales",
            areaServed: "RU",
            availableLanguage: ["ru"],
          },
        }
      : {}),
    // Профили галереи. WhatsApp — номер, а не страница профиля, поэтому не в sameAs.
    ...(() => {
      const profiles = messengerLinks(site.channels)
        .filter((l) => l.kind !== "whatsapp")
        .map((l) => l.href);
      return profiles.length > 0 ? { sameAs: profiles } : {};
    })(),
    // Aggregated from published AND verified testimonials; omitted below the threshold.
    ...(rating && rating.reviewCount >= MIN_REVIEWS_FOR_RATING
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.ratingValue,
            reviewCount: rating.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}

/** WebSite + SearchAction — enables the sitelinks search box in SERPs. */
export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#website`,
    url: site.url,
    name: site.name,
    inLanguage: "ru-RU",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${site.url}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/** ItemList for a catalog/category/era grid (URL list only — no pricing here). */
export function buildItemListJsonLd(
  items: { slug: string; title_ru: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${site.url}/item/${it.slug}`,
      name: it.title_ru,
    })),
  };
}

export function buildFaqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

export function buildArticleJsonLd(post: {
  slug: string;
  title_ru: string;
  excerpt_ru: string | null;
  seo_description: string | null;
  cover_path?: string | null;
  published_at: string | null;
  updated_at?: string | null;
}) {
  const cover = publicImageUrl(post.cover_path, 1200);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title_ru,
    description: post.seo_description ?? post.excerpt_ru ?? undefined,
    ...(cover ? { image: [cover] } : {}),
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at ?? post.published_at ?? undefined,
    url: `${site.url}/journal/${post.slug}`,
    author: { "@type": "Organization", name: site.legalName },
    publisher: { "@type": "Organization", name: site.legalName },
  };
}
