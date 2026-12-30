import { visibleSelections, selectionPath } from "@/lib/seo/selections";
import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getSitemapItems } from "@/lib/queries/items";
import { getLandingStats, type LandingStat } from "@/lib/queries/taxonomy";
import { getJournalSitemapEntries } from "@/lib/queries/content";
import { getReferenceSitemapEntries } from "@/lib/queries/marks";
import { getGlossarySitemapEntries } from "@/lib/queries/glossary";
import { publicImageUrl } from "@/lib/supabase/storage";
import { MIN_LANDING_ITEMS } from "@/lib/seo/landing";
import { publishedSignatures } from "@/lib/knowledge/signature-index";
import { SIGNATURES_PATH } from "@/lib/knowledge/signatures";

/** Фото предмета в sitemap: обложка и следующие по порядку витрины. */
const IMAGES_PER_ITEM = 1000;

/**
 * sitemap.xml. Лендинг раздела, эпохи или мастера — только с опубликованными предметами (у
 * пустого `noindex`, §8); его дата — самая свежая правка его предметов. Статья — `updated_at`,
 * иначе `published_at`; статические страницы — без даты. Фото — абсолютные адреса /media
 * на домене сайта. Любой сбой чтения — исключение (не урезанный список).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl.replace(/\/$/, "");

  const [items, landings, journal, reference, glossary] = await Promise.all([
    getSitemapItems(),
    getLandingStats(),
    getJournalSitemapEntries(),
    getReferenceSitemapEntries(),
    getGlossarySitemapEntries(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/sections`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/brands`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/collectors`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/journal`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/marki`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/marki/priznaki`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/slovar`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/guarantees`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/concierge`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/sell`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/politika-konfidencialnosti`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/oferta`, changeFrequency: "yearly", priority: 0.3 },
  ];

  if (publishedSignatures.length) {
    staticPages.push({ url: base + SIGNATURES_PATH, changeFrequency: "monthly", priority: 0.6 });
  }

  const available = items.filter((item) => item.status === "in_stock" && item.images.length > 0);
  for (const group of visibleSelections(available)) {
    staticPages.push({ url: base + selectionPath(group), changeFrequency: "daily", priority: 0.7 });
  }

  const itemPages: MetadataRoute.Sitemap = items.map((i) => {
    const images = [...new Set(i.images)]
      .map((path) => publicImageUrl(path))
      .filter((url): url is string => url !== null)
      .slice(0, IMAGES_PER_ITEM);
    return {
      url: `${base}/item/${i.slug}`,
      lastModified: new Date(i.updated_at),
      changeFrequency: "weekly",
      priority: 0.8,
      ...(images.length > 0 ? { images } : {}),
    };
  });

  const landingPages = (
    prefix: "category" | "era" | "maker",
    stats: Map<string, LandingStat>,
    priority: number,
  ): MetadataRoute.Sitemap =>
    [...stats]
      .filter(([, s]) => s.count >= MIN_LANDING_ITEMS)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([slug, s]) => ({
        url: `${base}/${prefix}/${slug}`,
        lastModified: new Date(s.lastModified),
        changeFrequency: "weekly",
        priority,
      }));

  const journalPages: MetadataRoute.Sitemap = journal.map((j) => ({
    url: `${base}/journal/${j.slug}`,
    lastModified: new Date(j.lastModified),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  // Справочник марок: страны, фабрики, индексируемые марки и надписи (отбор — в запросе).
  const referencePages: MetadataRoute.Sitemap = reference.filter(r => {
    if (!r.path.startsWith("/maker/")) return true;
    const stat = landings.maker.get(r.path.slice("/maker/".length));
    return !stat || stat.count < MIN_LANDING_ITEMS;
  }).map((r) => {
    const images = r.images
      .map((path) => publicImageUrl(path))
      .filter((url): url is string => url !== null)
      .slice(0, IMAGES_PER_ITEM);
    return {
      url: `${base}${r.path}`,
      ...(r.lastModified ? { lastModified: new Date(r.lastModified) } : {}),
      changeFrequency: "monthly",
      priority: 0.6,
      ...(images.length > 0 ? { images } : {}),
    };
  });

  return [
    ...staticPages,
    ...itemPages,
    ...landingPages("category", landings.category, 0.7),
    ...landingPages("era", landings.era, 0.6),
    ...landingPages("maker", landings.maker, 0.7),
    ...journalPages,
    ...referencePages,
    // Словарь: только индексируемые термины (isTermIndexable), отбор — в запросе.
    ...glossary.map((g) => ({
      url: `${base}${g.path}`,
      lastModified: new Date(g.lastModified),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
