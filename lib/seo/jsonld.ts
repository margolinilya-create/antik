import { env } from "@/lib/env";
import { publicImageUrl } from "@/lib/supabase/storage";
import { JOURNAL_AUTHOR, site } from "@/lib/site";
import { coverFor } from "@/lib/journal-covers";
import { messengerLinks } from "@/lib/messengers";
import { itemMetaDescription } from "@/lib/seo/item-meta";
import type { ItemDetail } from "@/types/database";

/** Состояние предмета → schema.org itemCondition (на уровне Product: Offer у нас нет). */
function itemCondition(condition: ItemDetail["condition"]): string | undefined {
  if (!condition) return undefined;
  return condition === "restored"
    ? "https://schema.org/RefurbishedCondition"
    : "https://schema.org/UsedCondition";
}

/**
 * Product JSON-LD уникального предмета — **без Offer для любого статуса** (решение владельца: цены нет —
 * нет и Offer; Offer без `price` Google тоже считает ошибкой). Поэтому отчёт Google Search Console
 * «Сниппеты товаров» ожидаемо помечает эти страницы: для расширенного сниппета товара Google нужен
 * `offers`, `review` или `aggregateRating`, а честной формы без цены нет. На ранжирование это не влияет.
 * Статус (в наличии / в резерве / продано) виден на странице. Нет `sku` (у уникальных предметов
 * артикулов нет, §2.2) и `releaseDate` (ждёт дату, а у нас «конец XIX века»); `productionDate` —
 * только точный год (`year_made_from === year_made_to`).
 */
export function buildProductJsonLd(item: ItemDetail) {
  const url = `${env.siteUrl}/item/${item.slug}`;

  // Фото — с домена сайта (/media): Storage отвечает X-Robots-Tag: none.
  const images = item.images
    .map((img) => publicImageUrl(img.storage_path, 1200))
    .filter((u): u is string => u !== null);

  // Полный текст владельца; без него — то же, что в мета-описании. Пустой строки не бывает.
  const description = item.description_ru?.replace(/\s+/g, " ").trim() || itemMetaDescription(item);
  const condition = itemCondition(item.condition);
  const material = item.materials.map((m) => m.name_ru).join(", ");
  const exactYear =
    item.year_made_from != null && item.year_made_from === item.year_made_to
      ? String(item.year_made_from)
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    url,
    name: item.title_ru,
    ...(description ? { description } : {}),
    ...(images.length > 0 ? { image: images } : {}),
    ...(item.category ? { category: item.category.name_ru } : {}),
    ...(material ? { material } : {}),
    ...(item.maker
      ? { brand: { "@type": "Brand", name: item.maker.name_ru } }
      : {}),
    ...(condition ? { itemCondition: condition } : {}),
    ...(/^\d{4}$/.test(exactYear ?? "") ? { productionDate: exactYear } : {}),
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
  country?: string | null;
  founded?: string | null;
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
    // Без foundingDate (у Brand его нет) и areaServed (страна мануфактуры — не зона обслуживания):
    // страна и год основания видны в тексте страницы мастера.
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
    // Растровый логотип 512 px (app/icon.png, scripts/generate-icons.mjs): Google ждёт ≥ 112 px.
    logo: `${site.url}/icon.png`,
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
  // Обложка — как на странице: загруженное фото (с домена сайта, /media), иначе курируемая из public/journal.
  const curated = coverFor(post.slug);
  const cover =
    publicImageUrl(post.cover_path, 1200) ?? (curated ? new URL(curated.src, site.url).href : null);
  const url = `${site.url}/journal/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title_ru,
    description: post.seo_description ?? post.excerpt_ru ?? undefined,
    ...(cover ? { image: [cover] } : {}),
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at ?? post.published_at ?? undefined,
    url,
    mainEntityOfPage: url,
    // Автор — та же подпись, что под заголовком статьи; издатель — галерея из layout витрины.
    author: { "@type": "Organization", name: JOURNAL_AUTHOR, url: `${site.url}/about` },
    publisher: { "@id": `${site.url}/#gallery` },
  };
}
