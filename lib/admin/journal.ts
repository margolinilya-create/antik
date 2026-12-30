import { SLUG_PATTERN } from "@/lib/validation/slug";

/** Адрес статьи — общее правило адреса (lib/validation/slug.ts). */
export const JOURNAL_SLUG = SLUG_PATTERN;

/** Дата публикации после сохранения: первая публикация — сейчас, повторная — прежняя, снятие — null. */
export function nextPublishedAt(publish: boolean, current: string | null, now: Date): string | null {
  if (!publish) return null;
  return current ?? now.toISOString();
}

/**
 * Что ревалидировать и о чём сообщить IndexNow после сохранения статьи. Статья, которой
 * не было и нет на витрине, публичных страниц не меняет. Главная — из-за «Топа журнала».
 */
export function journalPaths(p: {
  slug: string;
  oldSlug: string | null;
  wasPublished: boolean;
  isPublished: boolean;
}): { revalidate: string[]; ping: string[] } {
  if (!p.wasPublished && !p.isPublished) return { revalidate: [], ping: [] };
  const pages = [...new Set([p.slug, p.oldSlug].filter((s): s is string => Boolean(s)))].map(
    (s) => `/journal/${s}`,
  );
  return {
    revalidate: [
      "/journal", "/", "/sitemap.xml", "/collectors", "/(storefront)/maker/[slug]",
      "/(storefront)/marki/[maker]", "/(storefront)/marki/[maker]/[mark]",
      "/(storefront)/journal/[slug]", "/(storefront)/slovar/[term]", ...pages,
    ],
    ping: ["/journal", ...pages],
  };
}
