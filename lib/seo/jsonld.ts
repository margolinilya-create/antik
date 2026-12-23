import { richTextToPlainText } from "@/lib/content/rich-text";
import { env } from "@/lib/env";
import { publicImageUrl } from "@/lib/supabase/storage";
import { JOURNAL_AUTHOR, site } from "@/lib/site";
import { coverFor } from "@/lib/journal-covers";
import { messengerLinks } from "@/lib/messengers";
import { itemMetaDescription } from "@/lib/seo/item-meta";
import { PRICE_MAX } from "@/lib/validation/item";
import type { ItemDetail } from "@/types/database";
import type { FactoryReference, MarkDetail, MarkImage } from "@/lib/reference/types";
import { GLOSSARY_PATH, type GlossaryTermDetail } from "@/lib/reference/glossary";
import { markDescription, markTitle } from "@/lib/seo/reference";
import { markGuide } from "@/lib/reference/guide";

/** Состояние предмета → schema.org itemCondition на уровне Product. */
function itemCondition(condition: ItemDetail["condition"]): string | undefined {
  if (!condition) return undefined;
  return condition === "restored"
    ? "https://schema.org/RefurbishedCondition"
    : "https://schema.org/UsedCondition";
}

/** Карточка показывает цену без дробной части. В разметке ничего не округляем. */
function productOffer(item: ItemDetail, url: string) {
  const { price, currency } = item;
  if (
    item.status !== "in_stock" || item.price_on_request !== false ||
    price == null || !Number.isSafeInteger(price) || price <= 0 || price > PRICE_MAX ||
    (currency !== "RUB" && currency !== "USD" && currency !== "EUR")
  ) return null;

  return {
    "@type": "Offer",
    url,
    price,
    priceCurrency: currency,
    availability: "https://schema.org/InStock",
  };
}

/** Уникальный предмет без sku. Год изготовления указываем только при точной датировке. */
export function buildProductJsonLd(item: ItemDetail) {
  const url = `${env.siteUrl.replace(/\/+$/, "")}/item/${item.slug}`;
  const offers = productOffer(item, url);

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
      ? { brand: brandIdentity(item.maker, item.maker.show_in_store) }
      : {}),
    ...(condition ? { itemCondition: condition } : {}),
    ...(offers ? { offers } : {}),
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

/** У предмета и страницы бренда один идентификатор. У справочника без витрины нет /maker/. */
function brandIdentity(
  maker: Pick<NonNullable<ItemDetail["maker"]>, "slug" | "name_ru" | "name_en">,
  hasStorePage: boolean,
) {
  const url = `${env.siteUrl}/maker/${maker.slug}`;
  return {
    "@type": "Brand",
    name: maker.name_ru,
    ...(maker.name_en && maker.name_en !== maker.name_ru ? { alternateName: maker.name_en } : {}),
    ...(hasStorePage ? { "@id": `${url}#brand`, url } : {}),
  };
}

export function buildBrandJsonLd(maker: {
  slug: string;
  name_ru: string;
  name_en: string | null;
  bio_ru: string | null;
  seo_description: string | null;
}) {
  return {
    "@context": "https://schema.org",
    ...brandIdentity(maker, true),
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
    // Уровень цен галереи не подтверждён (§2.4).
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

/** Название и условия услуги берём из видимого вступления. Цена сделки не задана. */
export function buildServiceJsonLd(path: "/sell" | "/concierge", name: string, description: string) {
  const url = new URL(path, site.url).href;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    url,
    name,
    description,
    provider: { "@id": `${site.url}/#gallery` },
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

// Метрика читает text и определяет границы материала по якорю @id.
export const ARTICLE_BODY_ID = "article-body";

function articleContent(url: string, sections: (string | null)[]) {
  const articleBody = sections.map(richTextToPlainText).filter(Boolean).join("\n\n");
  return articleBody ? { "@id": `${url}#${ARTICLE_BODY_ID}`, articleBody, text: articleBody } : {};
}

export function buildArticleJsonLd(post: {
  body_ru: string | null;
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
    ...articleContent(url, [post.body_ru]),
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

// --- Справочник марок (/marki) ---------------------------------------------

/** Страница марки — справочная статья о марке фабрики; без Offer (товара нет). */
export function buildMarkJsonLd(m: MarkDetail) {
  const url = `${site.url}/marki/${m.maker_slug}/${m.slug}`;
  const images = m.images
    .map((img) => publicImageUrl(img.storage_path, 1200))
    .filter((u): u is string => Boolean(u));
  const citation = m.sources.map((s) => s.url ?? s.title);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    ...articleContent(url, [m.description_ru, m.dating_ru, m.confusions_ru, m.fakes_ru, m.notes_ru]),
    headline: markTitle(m),
    description: markDescription(m),
    inLanguage: "ru",
    dateModified: m.updated_at,
    url,
    mainEntityOfPage: url,
    about: {
      "@type": "Organization",
      name: m.maker_name_ru,
      url: `${site.url}/marki/${m.maker_slug}`,
    },
    ...(images.length ? { image: images } : {}),
    ...(citation.length ? { citation } : {}),
    author: { "@type": "Organization", name: JOURNAL_AUTHOR, url: `${site.url}/about` },
    publisher: { "@id": `${site.url}/#gallery` },
  };
}

/**
 * Для Commons указываем автора и лицензию, для музейных снимков и книг — подпись и источник.
 * Схемы и подсказки RELIQUA сопровождаем пояснением и ссылкой для сверки.
 */
export function buildImageObjectJsonLd(img: MarkImage) {
  const guide = img.source === "own_upload" && markGuide(img.storage_path);
  if (!guide && img.source !== "commons" && img.source !== "book" && img.source !== "museum") return null;
  const contentUrl = publicImageUrl(img.storage_path, 1200);
  if (!contentUrl) return null;
  if (guide) {
    return {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      contentUrl,
      caption: img.alt_ru ?? guide.label,
      description: guide.note,
      creator: { "@type": "Organization", name: "RELIQUA" },
      creditText: "RELIQUA",
      ...(img.source_page_url?.startsWith("https://") ? { citation: img.source_page_url } : {}),
    };
  }
  if (img.source === "book" || img.source === "museum") {
    return {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      contentUrl,
      ...(img.author ? { creditText: img.author } : {}),
      ...(img.license_url ? { license: img.license_url } : {}),
      ...(img.source_page_url ? { isBasedOn: img.source_page_url } : {}),
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl,
    ...(img.author ? { creator: { "@type": "Person", name: img.author }, creditText: img.author } : {}),
    ...(img.license_url ? { license: img.license_url } : {}),
    ...(img.source_page_url ? { acquireLicensePage: img.source_page_url } : {}),
  };
}

/** Фабрика в справочнике. Дата закрытия — только если фабрика закрыта. */
export function buildFactoryJsonLd(f: FactoryReference) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: f.name_ru,
    ...(f.name_original ? { alternateName: f.name_original } : {}),
    ...(f.active_from != null ? { foundingDate: String(f.active_from) } : {}),
    ...(f.active_to != null ? { dissolutionDate: String(f.active_to) } : {}),
    ...(f.city ? { address: { "@type": "PostalAddress", addressLocality: f.city } } : {}),
    url: `${site.url}/marki/${f.slug}`,
  };
}

/** Список ссылок на страницы сайта (фабрики, марки). buildItemListJsonLd ведёт только на /item/. */
export function buildLinkListJsonLd(entries: { url: string; name: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: e.name,
      url: new URL(e.url, site.url).href,
    })),
  };
}

// --- Словарь (/slovar) ----------------------------------------------------------

/** Термин словаря: DefinedTerm в наборе терминов словаря (DefinedTermSet — страница /slovar). */
export function buildDefinedTermJsonLd(t: GlossaryTermDetail) {
  const url = `${site.url}${GLOSSARY_PATH}/${t.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: t.term_ru,
    ...(t.term_original ? { alternateName: t.term_original } : {}),
    ...(t.short_def_ru?.trim() ? { description: t.short_def_ru.trim() } : {}),
    url,
    inLanguage: "ru",
    inDefinedTermSet: {
      "@type": "DefinedTermSet",
      name: "Словарь фарфора RELIQUA",
      url: `${site.url}${GLOSSARY_PATH}`,
    },
  };
}
