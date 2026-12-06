import "server-only";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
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

export async function listTestimonials(limit = 6): Promise<Testimonial[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("testimonials")
    .select("id, author_name, author_role, text_ru, rating, source, source_url")
    .eq("is_published", true)
    // §2.7: без источника на витрину не попадает — ни null, ни пустая или пробельная строка.
    .filter("source", "match", "\\S")
    .order("sort_order")
    .limit(limit);
  return (data as Testimonial[]) ?? [];
}

/** Aggregate rating across published and verified testimonials (for Organization JSON-LD). */
export async function getTestimonialStats(): Promise<{
  ratingValue: number;
  reviewCount: number;
}> {
  if (!isSupabaseConfigured) return { ratingValue: 0, reviewCount: 0 };
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("testimonials")
    .select("rating")
    .eq("is_published", true)
    .eq("is_verified", true);
  const rows = (data as { rating: number }[]) ?? [];
  if (rows.length === 0) return { ratingValue: 0, reviewCount: 0 };
  const avg = rows.reduce((s, r) => s + (r.rating ?? 0), 0) / rows.length;
  return {
    ratingValue: Math.round(avg * 10) / 10,
    reviewCount: rows.length,
  };
}

export async function listJournalPosts(limit = 12): Promise<JournalPost[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("journal_posts")
    .select("id, slug, title_ru, excerpt_ru, cover_path, published_at, is_featured")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .limit(limit);
  return (data as JournalPost[]) ?? [];
}

/**
 * Editorial "Топ журнала" — curated featured posts, newest first.
 * Falls back to the latest posts when nothing is flagged featured yet.
 */
export async function listFeaturedJournalPosts(limit = 3): Promise<JournalPost[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("journal_posts")
    .select("id, slug, title_ru, excerpt_ru, cover_path, published_at, is_featured")
    .not("published_at", "is", null)
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(limit);
  const featured = (data as JournalPost[]) ?? [];
  if (featured.length > 0) return featured;
  return listJournalPosts(limit);
}

const POST_LIST_COLS =
  "id, slug, title_ru, excerpt_ru, cover_path, published_at, is_featured";

/**
 * Журнальная половина «поиска по всему сайту». Основной проход — русский
 * tsvector (колонка search_tsv), запасной — подстрока в заголовке, чтобы
 * опечатки и обрывки слов не давали пустую выдачу.
 */
export async function searchJournalPosts(
  q: string,
  limit = 8,
): Promise<JournalPost[]> {
  const term = q.trim();
  if (!isSupabaseConfigured || !term) return [];
  const supabase = createStaticClient();

  const { data } = await supabase
    .from("journal_posts")
    .select(POST_LIST_COLS)
    .not("published_at", "is", null)
    .textSearch("search_tsv", term, { type: "websearch", config: "russian" })
    .order("published_at", { ascending: false })
    .limit(limit);
  const hits = (data as JournalPost[]) ?? [];
  if (hits.length > 0) return hits;

  // `%` и `_` в запросе — обычные символы, а не подстановочные знаки.
  const pattern = `%${term.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const { data: fuzzy } = await supabase
    .from("journal_posts")
    .select(POST_LIST_COLS)
    .not("published_at", "is", null)
    .ilike("title_ru", pattern)
    .order("published_at", { ascending: false })
    .limit(limit);
  return (fuzzy as JournalPost[]) ?? [];
}

export async function getJournalPost(slug: string): Promise<JournalPost | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("journal_posts")
    .select("*")
    .eq("slug", slug)
    .not("published_at", "is", null)
    .single();
  return (data as JournalPost | null) ?? null;
}

export async function getJournalSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const { data } = await supabase
    .from("journal_posts")
    .select("slug")
    .not("published_at", "is", null);
  return ((data as { slug: string }[]) ?? []).map((r) => r.slug);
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
  const { data } = await supabase.rpc("search_items", {
    filters: { category: categorySlug, limit: limit + 8, sort: "newest" },
  });
  const result = (data as { items: ItemListRow[] } | null)?.items ?? [];
  return result
    .filter((i) => i.slug !== excludeSlug && i.status === "in_stock")
    .slice(0, limit);
}
