import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { SITEMAP_ROW_LIMIT, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";
import { mapSources } from "@/lib/reference/map";
import { normalizeKnowledgeText } from "@/lib/knowledge/search";
import {
  isTermIndexable,
  type GlossaryTermDetail,
  type GlossaryTermSummary,
} from "@/lib/reference/glossary";
import type { Source } from "@/lib/reference/types";

// Чтения словаря (/slovar). Публичность решает RLS (0032): аноним видит только опубликованные
// термины и их источники. Конвенция lib/queries/result.ts: без env — пусто; строки нет — null;
// сбой БД — QueryError.

const SUMMARY = "slug, term_ru, term_original, short_def_ru";
const SOURCE = "locator, supports, source:reference_sources(id, title, author, year, publisher, url, kind, reliability)";

type Row = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const ref = (v: unknown): { slug: string; name_ru: string } | null => {
  const r = Array.isArray(v) ? v[0] : v;
  return r && typeof r === "object" && str((r as Row).slug) && str((r as Row).name_ru)
    ? { slug: String((r as Row).slug), name_ru: String((r as Row).name_ru) }
    : null;
};

const summary = (r: Row): GlossaryTermSummary => ({
  slug: String(r.slug),
  term_ru: String(r.term_ru),
  term_original: str(r.term_original),
  short_def_ru: str(r.short_def_ru),
});

/** Все термины для списка; с `q` — поиск по термину, оригиналу и краткому определению. */
export async function listGlossaryTerms(q?: string): Promise<GlossaryTermSummary[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase.from("glossary_terms").select(SUMMARY).order("term_ru").order("id").limit(1000);
  const terms = (must("glossary.list", result) as Row[]).map(summary);
  if (!q) return terms;
  const needle = normalizeKnowledgeText(q);
  return needle ? terms.filter(term => [term.term_ru, term.term_original, term.short_def_ru]
    .some(field => field && normalizeKnowledgeText(field).includes(needle))) : [];
}

export const getGlossaryTerm = cache(async (slug: string): Promise<GlossaryTermDetail | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const result = await supabase
    .from("glossary_terms")
    .select(
      `${SUMMARY}, body_ru, seo_title, seo_description, updated_at, ` +
        `material:materials(slug, name_ru), technique:techniques(slug, name_ru), sources:glossary_sources(${SOURCE})`,
    )
    .eq("slug", slug)
    .maybeSingle();
  const row = mustMaybe("glossary.term", result) as Row | null;
  if (!row) return null;
  return {
    ...summary(row),
    body_ru: str(row.body_ru),
    seo_title: str(row.seo_title),
    seo_description: str(row.seo_description),
    updated_at: String(row.updated_at),
    sources: mapSources(row.sources),
    material: ref(row.material),
    technique: ref(row.technique),
  };
});

export async function getGlossarySlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string }>(
    "glossary.slugs",
    (from, to) => supabase.from("glossary_terms").select("slug").order("slug").range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => r.slug);
}

/** Индексируемые термины для sitemap (тонкие — noindex и вне sitemap, как марки). */
export async function getGlossarySitemapEntries(): Promise<{ path: string; lastModified: string }[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string; updated_at: string; body_ru: string | null; sources: unknown[] | null }>(
    "glossary.sitemap",
    (from, to) =>
      supabase
        .from("glossary_terms")
        .select("slug, updated_at, body_ru, sources:glossary_sources(source_id)")
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows
    .filter((r) => isTermIndexable({ body_ru: r.body_ru, sources: (r.sources ?? []) as Source[] }))
    .map((r) => ({ path: `/slovar/${r.slug}`, lastModified: r.updated_at }));
}
