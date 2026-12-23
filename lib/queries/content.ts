import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { SITEMAP_ROW_LIMIT, bestEffort, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";
import type { ItemListRow } from "@/types/database";

export interface Testimonial {
  id: string;
  author_name: string;
  author_role: string | null;
  text_ru: string;
  rating: number;
  source: string | null;
  source_url: string | null;
}

export interface JournalPost {
  id: string;
  slug: string;
  title_ru: string;
  excerpt_ru: string | null;
  body_ru: string | null;
  cover_path: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  updated_at: string | null;
  is_featured: boolean;
}


/** Best-effort: при сбое БД — пустой список (см. `bestEffort`). */
export async function listTestimonials(limit = 6): Promise<Testimonial[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  return bestEffort(async () => {
    const result = await supabase
      .from("testimonials")
    .select("id, author_name, author_role, text_ru, rating, source, source_url")
      .eq("is_published", true)
      // §2.7: без источника на витрину не попадает — ни null, ни пустая или пробельная строка.
      .filter("source", "match", "\\S")
      .order("sort_order")
      .limit(limit);
    return must("testimonials.list", result) as Testimonial[];
  }, []);
}

/**
 * Aggregate rating across published and verified testimonials (for Organization JSON-LD).
 * Best-effort: при сбое БД — нули, рейтинга в разметке нет (см. `bestEffort`).
 */
export async function getTestimonialStats(): Promise<{
  ratingValue: number;
  reviewCount: number;
}> {
  if (!isSupabaseConfigured) return { ratingValue: 0, reviewCount: 0 };
  const supabase = createStaticClient();
  const rows = await bestEffort(async () => {
    const result = await supabase
      .from("testimonials")
      .select("rating")
      .eq("is_published", true)
      .eq("is_verified", true);
    return must("testimonials.stats", result) as { rating: number }[];
  }, []);
  if (rows.length === 0) return { ratingValue: 0, reviewCount: 0 };
  const avg = rows.reduce((s, r) => s + (r.rating ?? 0), 0) / rows.length;
  return {
    ratingValue: Math.round(avg * 10) / 10,
    reviewCount: rows.length,
  };
}

/**
 * Статья видна на витрине, когда дата публикации задана и уже наступила (как `journalIsPublished` в
 * админке): дата в будущем — отложенная статья, её нет ни в списках, ни на своей странице (404), ни в
 * поиске и sitemap. ISR: отложенная статья появится с ближайшей регенерацией после своей даты.
 */
function publishedBefore(): string {
  return new Date().toISOString();
}

export async function listJournalPosts(limit = 12): Promise<JournalPost[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("journal_posts")
    .select("id, slug, title_ru, excerpt_ru, cover_path, published_at, is_featured")
    .not("published_at", "is", null)
    .lte("published_at", publishedBefore())
    .order("published_at", { ascending: false })
    .order("slug", { ascending: true })
    .limit(limit);
  return must("journal.list", result) as JournalPost[];
}

/**
 * Editorial "Топ журнала" — curated featured posts, newest first.
 * Falls back to the latest posts when nothing is flagged featured yet (только на пустой
 * ответ: сбой БД — исключение, без запасного запроса).
 */
export async function listFeaturedJournalPosts(limit = 3): Promise<JournalPost[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("journal_posts")
    .select("id, slug, title_ru, excerpt_ru, cover_path, published_at, is_featured")
    .not("published_at", "is", null)
    .lte("published_at", publishedBefore())
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .order("slug", { ascending: true })
    .limit(limit);
  const featured = must("journal.featured", result) as JournalPost[];
  if (featured.length > 0) return featured;
  return listJournalPosts(limit);
}

const POST_LIST_COLS =
  "id, slug, title_ru, excerpt_ru, cover_path, published_at, is_featured";

/**
 * Журнальная половина «поиска по всему сайту». Основной проход — русский
 * tsvector (колонка search_tsv), запасной — подстрока в заголовке, чтобы
 * опечатки и обрывки слов не давали пустую выдачу. Запасной — только на пустой ответ,
 * не на сбой: сбой любого прохода — исключение.
 */
export async function searchJournalPosts(
  q: string,
  limit = 8,
): Promise<JournalPost[]> {
  const term = q.trim();
  if (!isSupabaseConfigured || !term) return [];
  const supabase = createStaticClient();

  const fts = await supabase
    .from("journal_posts")
    .select(POST_LIST_COLS)
    .not("published_at", "is", null)
    .lte("published_at", publishedBefore())
    .textSearch("search_tsv", term, { type: "websearch", config: "russian" })
    .order("published_at", { ascending: false })
    .order("slug", { ascending: true })
    .limit(limit);
  const hits = must("journal.search", fts) as JournalPost[];
  if (hits.length > 0) return hits;

  // `%` и `_` в запросе — обычные символы, а не подстановочные знаки.
  const pattern = `%${term.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const fuzzy = await supabase
    .from("journal_posts")
    .select(POST_LIST_COLS)
    .not("published_at", "is", null)
    .lte("published_at", publishedBefore())
    .ilike("title_ru", pattern)
    .order("published_at", { ascending: false })
    .order("slug", { ascending: true })
    .limit(limit);
  return must("journal.searchTitle", fuzzy) as JournalPost[];
}

/**
 * Опубликованная статья по slug: `null` — статьи нет (404); сбой БД — исключение.
 * Мемоизирована на запрос: generateMetadata и страница видят один ответ.
 */
export const getJournalPost = cache(async (slug: string): Promise<JournalPost | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const result = await supabase
    .from("journal_posts")
    .select("*")
    .eq("slug", slug)
    .not("published_at", "is", null)
    .lte("published_at", publishedBefore())
    .maybeSingle();
  return mustMaybe("journal.bySlug", result) as JournalPost | null;
});

/** Slug опубликованных статей для generateStaticParams / sitemap — постранично, без усечения. */
export async function getJournalSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string }>(
    "journal.slugs",
    (from, to) =>
      supabase
        .from("journal_posts")
        .select("slug")
        .not("published_at", "is", null)
        .lte("published_at", publishedBefore())
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => r.slug);
}

/**
 * Опубликованные статьи для sitemap: slug и дата правки (`updated_at`, иначе `published_at`) —
 * постранично, без усечения; сбой — исключение.
 */
export async function getJournalSitemapEntries(): Promise<{ slug: string; lastModified: string }[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string; published_at: string; updated_at: string | null }>(
    "journal.sitemap",
    (from, to) =>
      supabase
        .from("journal_posts")
        .select("slug, published_at, updated_at")
        .not("published_at", "is", null)
        .lte("published_at", publishedBefore())
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => ({ slug: r.slug, lastModified: r.updated_at ?? r.published_at }));
}

/** Other in-stock items from the same category, for "Похожие предметы". */
export async function listRelatedItems(
  categorySlug: string | null,
  excludeSlug: string,
  limit = 4,
): Promise<ItemListRow[]> {
  if (!isSupabaseConfigured || !categorySlug) return [];
  const supabase = createStaticClient();
  // search_items returns in_stock | reserved | sold; over-fetch then keep only
  // in-stock so "Похожие предметы" never links to dead-end sold/reserved pages.
  const result = await supabase.rpc("search_items", {
    filters: { category: categorySlug, limit: limit + 8, sort: "newest" },
  });
  const { items } = must("items.related", result) as { items: ItemListRow[] };
  return (items ?? [])
    .filter((i) => i.slug !== excludeSlug && i.status === "in_stock")
    .slice(0, limit);
}
