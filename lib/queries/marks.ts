import "server-only";
import { cache } from "react";
import { createStaticClient } from "@/lib/supabase/static";
import { isSupabaseConfigured } from "@/lib/env";
import { SITEMAP_ROW_LIMIT, fetchAllRows, must, mustMaybe } from "@/lib/queries/result";
import { orderImages } from "@/lib/images/order";
import { isLiveStatus, LIVE_STATUSES } from "@/lib/item-status";
import { mapMarkImages, mapSources, toMarkSummary } from "@/lib/reference/map";
import { markGuide } from "@/lib/reference/guide";
import { clueMarks, cluesForMark } from "@/lib/knowledge/connections";
import { resolveMarkQuery, withoutMarkWord } from "@/lib/knowledge/search";
import { countMarkFacets, type FacetRow } from "@/lib/reference/facets";
import { filtersToRpc, type MarkFilters } from "@/lib/reference/filters";
import { countryByCode } from "@/lib/reference/countries";
import { hasReviewedHistory, historyMetadata } from "@/lib/seo/history";
import { isClueIndexable, isMarkIndexable } from "@/lib/seo/reference";
import type {
  ClueDetail,
  ClueSummary,
  FactoryReference,
  FactoryRelation,
  FactorySummary,
  MakerKind,
  MarkDetail,
  MarkSummary,
  ReferenceStatus,
} from "@/lib/reference/types";
import type { ItemListRow } from "@/types/database";

// Чтения справочника марок (/marki). Публичность решает RLS (0030): аноним видит только
// опубликованные марки опубликованных фабрик и опубликованные надписи. Конвенция
// lib/queries/result.ts: без env — пусто; строки нет — null; сбой БД — QueryError.

const MARK_SUMMARY =
  "slug, name_ru, inscription_text, year_from, year_to, period_text, is_approximate, colors, mark_type, confidence, sort_order, " +
  "maker:makers!inner(slug, name_ru, country_code), images:mark_images(storage_path, source, alt_ru, sort_order)";

const SOURCE = "locator, supports, source:reference_sources(id, title, author, year, publisher, url, kind, reliability)";

const CLUE_SUMMARY = "slug, phrase, year_from, year_to, confidence";

type Row = Record<string, unknown>;

const summaries = (rows: unknown): MarkSummary[] =>
  (Array.isArray(rows) ? rows : [])
    .map(toMarkSummary)
    .filter((m): m is MarkSummary => m !== null)
    .sort(
      (a, b) =>
        (a.year_from ?? Infinity) - (b.year_from ?? Infinity) ||
        a.name_ru.localeCompare(b.name_ru, "ru"),
    );

const clueSummary = (r: Row): ClueSummary => ({
  slug: String(r.slug),
  phrase: String(r.phrase),
  year_from: (r.year_from as number | null) ?? null,
  year_to: (r.year_to as number | null) ?? null,
  confidence: (r.confidence as ClueSummary["confidence"]) ?? "low",
});

/** Те же ограничения публикации, что у search_marks, без ограничения первой страницей. */
export const getMarkFacets = cache(async () => {
  if (!isSupabaseConfigured) return countMarkFacets([]);
  const db = createStaticClient();
  const rows = await fetchAllRows<FacetRow>(
    "marks.facets",
    (from, to) => db.from("marks")
      .select("colors, motifs, mark_type, maker:makers!inner(country_code)")
      .eq("status", "published").eq("maker.reference_status", "published")
      .order("id").range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return countMarkFacets(rows);
});

// --- Фабрики ------------------------------------------------------------------

const FACTORY_FIELDS = "slug, name_ru, name_original, country_code, city, active_from, active_to";

/** Опубликованные фабрики справочника (страна — ISO-код) с числом опубликованных марок. */
export const listReferenceFactories = cache(
  async (countryCode?: string): Promise<FactorySummary[]> => {
    if (!isSupabaseConfigured) return [];
    const supabase = createStaticClient();
    const [factories, marks] = await Promise.all([
      fetchAllRows<Row>(
        "marks.factories",
        (from, to) => {
          let q = supabase
            .from("makers")
            .select(`id, ${FACTORY_FIELDS}`)
            .eq("reference_status", "published");
          if (countryCode) q = q.eq("country_code", countryCode);
          return q.order("name_ru").order("id").range(from, to);
        },
        SITEMAP_ROW_LIMIT,
      ),
      fetchAllRows<Row>(
        "marks.factoryMarkCounts",
        (from, to) => supabase.from("marks").select(`maker_id, ${MARK_SUMMARY}`).eq("status", "published").order("year_from").order("id").range(from, to),
        SITEMAP_ROW_LIMIT,
      ),
    ]);
    const counts = new Map<string, number>();
    const samples = new Map<string, MarkSummary>();
    const identities = new Map<string, MarkSummary>();
    for (const m of marks) {
      const makerId = String(m.maker_id);
      counts.set(makerId, (counts.get(makerId) ?? 0) + 1);
      const summary = toMarkSummary(m);
      if (summary?.image_path && !samples.has(makerId)) samples.set(makerId, summary);
      if (summary?.image_path && !markGuide(summary.image_path) && !identities.has(makerId)) identities.set(makerId, summary);
    }
    return factories.map((f) => ({
      id: String(f.id),
      slug: String(f.slug),
      name_ru: String(f.name_ru),
      name_original: (f.name_original as string | null) ?? null,
      country_code: (f.country_code as string | null) ?? null,
      city: (f.city as string | null) ?? null,
      active_from: (f.active_from as number | null) ?? null,
      active_to: (f.active_to as number | null) ?? null,
      mark_count: counts.get(String(f.id)) ?? 0,
      sample_mark: samples.get(String(f.id)) ?? null,
      identity_mark: identities.get(String(f.id)) ?? null,
    }));
  },
);

type RelationRow = { relation: FactoryRelation["relation"]; year: number | null; note_ru: string | null; other: Row | null };

/** Встроенная 1:1 строка maker_reference_texts: PostgREST отдаёт объект, null или (без FK-подсказки) массив. */
function bodyOf(embed: unknown): string | null {
  const one = Array.isArray(embed) ? embed[0] : embed;
  const body = (one as { body_ru?: unknown } | null | undefined)?.body_ru;
  return typeof body === "string" && body.trim() ? body : null;
}

/** Фабрика справочника со всеми опубликованными марками. `null` — нет или не опубликована. */
export const getFactoryReference = cache(
  async (makerSlug: string): Promise<FactoryReference | null> => {
    if (!isSupabaseConfigured) return null;
    const supabase = createStaticClient();
    const result = await supabase
      .from("makers")
      .select(
        `id, ${FACTORY_FIELDS}, kind, show_in_store, bio_ru, reference_updated_at, ` +
          // История — в своей таблице (RLS: только у опубликованной фабрики), связь 1:1 по maker_id.
          "text:maker_reference_texts(body_ru), " +
          `sources:maker_sources(${SOURCE}), ` +
          "rel_from:maker_relations!maker_relations_from_maker_id_fkey(relation, year, note_ru, " +
          "other:makers!maker_relations_to_maker_id_fkey(slug, name_ru, reference_status)), " +
          "rel_to:maker_relations!maker_relations_to_maker_id_fkey(relation, year, note_ru, " +
          "other:makers!maker_relations_from_maker_id_fkey(slug, name_ru, reference_status))",
      )
      .eq("slug", makerSlug)
      .eq("reference_status", "published")
      .maybeSingle();
    const row = mustMaybe("marks.factory", result) as Row | null;
    if (!row) return null;

    const marksResult = await supabase
      .from("marks")
      .select(MARK_SUMMARY)
      .eq("maker_id", String(row.id));
    const marks = summaries(must("marks.factoryMarks", marksResult));

    // Связь показываем, только если у второй фабрики есть опубликованная страница справочника.
    const relations: FactoryRelation[] = [];
    for (const [key, direction] of [["rel_from", "from"], ["rel_to", "to"]] as const) {
      for (const r of (row[key] as RelationRow[] | null) ?? []) {
        if (!r.other || r.other.reference_status !== "published") continue;
        relations.push({
          relation: r.relation,
          year: r.year,
          note_ru: r.note_ru,
          direction,
          other: { slug: String(r.other.slug), name_ru: String(r.other.name_ru) },
        });
      }
    }
    relations.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity));

    return {
      id: String(row.id),
      slug: String(row.slug),
      name_ru: String(row.name_ru),
      name_original: (row.name_original as string | null) ?? null,
      country_code: (row.country_code as string | null) ?? null,
      city: (row.city as string | null) ?? null,
      active_from: (row.active_from as number | null) ?? null,
      active_to: (row.active_to as number | null) ?? null,
      kind: row.kind as MakerKind,
      reference_body_ru: bodyOf(row.text),
      show_in_store: row.show_in_store !== false,
      // Те же условия, что у listBrands, без загрузки всего справочника ради ссылки.
      has_brand_page: row.show_in_store === true && row.bio_ru != null,
      reference_updated_at: (row.reference_updated_at as string | null) ?? null,
      marks,
      relations,
      sources: mapSources(row.sources),
    };
  },
);

/** slug опубликованных фабрик — для generateStaticParams. */
export async function getFactorySlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string }>(
    "marks.factorySlugs",
    (from, to) =>
      supabase
        .from("makers")
        .select("slug")
        .eq("reference_status", "published")
        .order("slug")
        .range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => r.slug);
}

// --- Марки ----------------------------------------------------------------------

const MARK_DETAIL =
  "id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type, " +
  "colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, " +
  "description_ru, dating_ru, fakes_ru, confusions_ru, notes_ru, seo_title, seo_description, status, " +
  "verified_at, updated_at, " +
  "maker:makers!inner(slug, name_ru, country_code), " +
  "images:mark_images(source, storage_path, alt_ru, author, license, license_url, source_page_url, width, height, sort_order), " +
  `sources:mark_sources(${SOURCE}), ` +
  `clues:mark_dating_clues(clue:dating_clues(${CLUE_SUMMARY})), ` +
  "item_marks(item:items(status, photos:item_images(storage_path, alt_ru, width, height, sort_order, shows_mark)))";

/**
 * Марка по адресу /marki/<фабрика>/<марка>. Фильтр по slug фабрики: slug марки чужой фабрики
 * даёт null (404). Мемоизирована на запрос.
 */
export const getMark = cache(
  async (makerSlug: string, markSlug: string): Promise<MarkDetail | null> => {
    if (!isSupabaseConfigured) return null;
    const supabase = createStaticClient();
    const result = await supabase
      .from("marks")
      .select(MARK_DETAIL)
      .eq("slug", markSlug)
      .eq("maker.slug", makerSlug)
      .maybeSingle();
    const row = mustMaybe("marks.mark", result) as Row | null;
    if (!row) return null;
    const summary = toMarkSummary(row);
    if (!summary || summary.maker_slug !== makerSlug) return null;

    const markImages = ((row.images as Row[] | null) ?? [])
      .slice()
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
    const itemPhotos = ((row.item_marks as { item: Row | null }[] | null) ?? [])
      .map((im) => im.item)
      .filter((it): it is Row => !!it && isLiveStatus(it.status))
      .flatMap((it) =>
        ((it.photos as Row[] | null) ?? [])
          .filter((p) => p.shows_mark === true)
          .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)),
      );
    const images = mapMarkImages(markImages, itemPhotos);
    const clues = ((row.clues as { clue: Row | null }[] | null) ?? [])
      .map((c) => c.clue)
      .filter((c): c is Row => !!c)
      .map(clueSummary);
    const extra = cluesForMark(makerSlug + "/" + markSlug).filter(slug => !clues.some(c => c.slug === slug));
    if (extra.length) clues.push(...(await listDatingClues()).filter(c => extra.includes(c.slug)));

    return {
      ...summary,
      image_path: images[0]?.storage_path ?? null,
      id: String(row.id),
      inscription_translation_ru: (row.inscription_translation_ru as string | null) ?? null,
      inscription_translit: (row.inscription_translit as string | null) ?? null,
      motifs: Array.isArray(row.motifs) ? (row.motifs as string[]) : [],
      placement_ru: (row.placement_ru as string | null) ?? null,
      description_ru: (row.description_ru as string | null) ?? null,
      dating_ru: (row.dating_ru as string | null) ?? null,
      fakes_ru: (row.fakes_ru as string | null) ?? null,
      confusions_ru: (row.confusions_ru as string | null) ?? null,
      notes_ru: (row.notes_ru as string | null) ?? null,
      seo_title: (row.seo_title as string | null) ?? null,
      seo_description: (row.seo_description as string | null) ?? null,
      status: row.status as ReferenceStatus,
      verified_at: (row.verified_at as string | null) ?? null,
      updated_at: String(row.updated_at),
      images,
      sources: mapSources(row.sources),
      clues,
    };
  },
);

/** Определитель: RPC search_marks (только опубликованное). */
export async function searchMarks(
  filters: MarkFilters,
): Promise<{ marks: MarkSummary[]; total: number; explanation?: string }> {
  const resolved = resolveMarkQuery(filters);
  const hits = await runMarkSearch(resolved.filters);
  if (hits.total) return { ...hits, explanation: resolved.explanation };
  // Поиск по надписи сохраняется, даже если у фабрики нет опубликованного справочника.
  const short = withoutMarkWord(filters.q ?? "");
  if (filters.q && short && short !== resolved.filters.q) {
    const retry = await runMarkSearch({ ...filters, q: short });
    if (retry.total) return { ...retry, explanation: short !== filters.q ? short : undefined };
  }
  return hits;
}

async function runMarkSearch(filters: MarkFilters) {
  if (!isSupabaseConfigured) return { marks: [], total: 0 };
  const supabase = createStaticClient();
  const result = await supabase.rpc("search_marks", { filters: filtersToRpc(filters) });
  const data = must("marks.search", result) as { marks?: unknown[]; total?: number } | null;
  const marks = (data?.marks ?? [])
    .map((m) => {
      const r = m as Row;
      return toMarkSummary({
        ...r,
        maker: { slug: r.maker_slug, name_ru: r.maker_name_ru, country_code: r.country_code },
      });
    })
    .filter((m): m is MarkSummary => m !== null);
  // RPC возвращает путь, но не происхождение. Один запрос для всей страницы выдачи.
  const paths = marks.flatMap(m => m.image_path && !markGuide(m.image_path) ? [m.image_path] : []);
  if (paths.length) {
    const { data: sources } = await supabase.from("mark_images").select("storage_path, source, alt_ru").in("storage_path", paths);
    const byPath = new Map((sources ?? []).map(row => [row.storage_path, row]));
    for (const mark of marks) {
      const image = mark.image_path && byPath.get(mark.image_path);
      if (image) {
        mark.image_source = image.source;
        mark.image_alt = image.alt_ru ?? undefined;
      }
    }
  }
  return { marks, total: data?.total ?? 0 };
}

/** Пары { maker, mark } опубликованных марок — для generateStaticParams. */
export async function getMarkParams(): Promise<{ maker: string; mark: string }[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string; maker: { slug: string } | null }>(
    "marks.markParams",
    (from, to) =>
      supabase.from("marks").select("slug, maker:makers!inner(slug)").order("id").range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.filter((r) => r.maker).map((r) => ({ maker: r.maker!.slug, mark: r.slug }));
}

/** Похожие марки других фабрик: общий мотив (с чем путают). Без мотивов — пусто. */
export async function listConfusableMarks(m: MarkDetail, limit = 4): Promise<MarkSummary[]> {
  if (!isSupabaseConfigured || m.motifs.length === 0) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("marks")
    .select(MARK_SUMMARY)
    .overlaps("motifs", m.motifs)
    .neq("id", m.id)
    .neq("maker.slug", m.maker_slug)
    .order("sort_order")
    .limit(limit);
  return summaries(must("marks.confusable", result));
}

/** Марки предмета (блок «Клеймо» карточки). Скрытые RLS марки не попадают. */
export async function listMarksForItem(itemId: string): Promise<MarkSummary[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("item_marks")
    .select(`mark:marks(${MARK_SUMMARY})`)
    .eq("item_id", itemId);
  const rows = must("marks.forItem", result) as { mark: unknown }[];
  return summaries(rows.map((r) => r.mark));
}

const ITEM_CARD =
  "id, slug, title_ru, subtitle_ru, price, currency, price_on_request, status, " +
  "category:categories(name_ru), era:eras(name_ru), maker:makers(name_ru), " +
  "images:item_images(storage_path, alt_ru, width, height, blurhash, blur_data_url, sort_order, is_primary), " +
  "item_marks!inner(mark_id)";

type ItemCardRow = Omit<ItemListRow, "category" | "era" | "maker" | "image"> & {
  category: { name_ru: string } | null;
  era: { name_ru: string } | null;
  maker: { name_ru: string } | null;
  images: NonNullable<ItemListRow["image"]>[] | null;
};

/** Предметы галереи с этой маркой: в наличии первыми, затем резерв и проданные. */
export async function listItemsWithMark(markId: string, limit = 8): Promise<ItemListRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("items")
    .select(ITEM_CARD)
    .eq("item_marks.mark_id", markId)
    .in("status", LIVE_STATUSES)
    .order("published_at", { ascending: false })
    .limit(limit * 3);
  const rows = must("marks.items", result) as unknown as ItemCardRow[];
  const rank = (s: ItemListRow["status"]) => LIVE_STATUSES.indexOf(s);
  return rows
    .map(
      (r): ItemListRow => ({
        id: r.id,
        slug: r.slug,
        title_ru: r.title_ru,
        subtitle_ru: r.subtitle_ru,
        price: r.price,
        currency: r.currency,
        price_on_request: r.price_on_request,
        status: r.status,
        category: r.category?.name_ru ?? null,
        era: r.era?.name_ru ?? null,
        maker: r.maker?.name_ru ?? null,
        image: orderImages(r.images ?? [])[0] ?? null,
      }),
    )
    .sort((a, b) => rank(a.status) - rank(b.status))
    .slice(0, limit);
}

// --- Датирующие надписи ---------------------------------------------------------

export async function listDatingClues(): Promise<ClueSummary[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const result = await supabase
    .from("dating_clues")
    .select(CLUE_SUMMARY)
    .order("sort_order")
    .order("phrase");
  return (must("marks.clues", result) as Row[]).map(clueSummary);
}

/** Проверяем обе части адреса. Совпадения slug на другой фабрике недостаточно. */
export async function publishedMarkExamples(paths: string[]): Promise<MarkSummary[]> {
  if (!paths.length || !isSupabaseConfigured) return [];
  const result = await createStaticClient().from("marks").select(MARK_SUMMARY)
    .eq("status", "published").eq("maker.reference_status", "published")
    .in("slug", paths.map(path => path.split("/")[1]));
  const marks = summaries(must("marks.examples", result));
  return marks.filter(mark => paths.includes(mark.maker_slug + "/" + mark.slug));
}

export const getDatingClue = cache(async (slug: string): Promise<ClueDetail | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = createStaticClient();
  const result = await supabase
    .from("dating_clues")
    .select(
      `${CLUE_SUMMARY}, explanation_ru, seo_title, seo_description, updated_at, ` +
        `sources:clue_sources(${SOURCE}), marks:mark_dating_clues(mark:marks(${MARK_SUMMARY}))`,
    )
    .eq("slug", slug)
    .maybeSingle();
  const row = mustMaybe("marks.clue", result) as Row | null;
  if (!row) return null;
  const marks = summaries(((row.marks as { mark: unknown }[] | null) ?? []).map(m => m.mark));
  const existing = new Set(marks.map(mark => mark.maker_slug + "/" + mark.slug));
  const extra = (clueMarks.get(slug) ?? []).filter(path => !existing.has(path));
  marks.push(...await publishedMarkExamples(extra));
  return {
    ...clueSummary(row),
    explanation_ru: (row.explanation_ru as string | null) ?? null,
    seo_title: (row.seo_title as string | null) ?? null,
    seo_description: (row.seo_description as string | null) ?? null,
    updated_at: String(row.updated_at),
    sources: mapSources(row.sources),
    marks,
  };
});

export async function getClueSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const rows = await fetchAllRows<{ slug: string }>(
    "marks.clueSlugs",
    (from, to) => supabase.from("dating_clues").select("slug").order("slug").range(from, to),
    SITEMAP_ROW_LIMIT,
  );
  return rows.map((r) => r.slug);
}

// --- Sitemap ----------------------------------------------------------------------

export interface ReferenceSitemapEntry {
  path: string;
  lastModified: string | null;
  /** Пути фото в bucket. */
  images: string[];
}

type SitemapMarkRow = {
  slug: string;
  status: ReferenceStatus;
  updated_at: string;
  description_ru: string | null;
  maker: { id: string; slug: string; country_code: string | null; reference_updated_at: string | null } | null;
  sources: { source_id: string }[] | null;
  images: { storage_path: string; sort_order: number | null }[] | null;
};

const later = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

/**
 * Страницы справочника для sitemap: страны и фабрики с опубликованными марками, индексируемые
 * марки (isMarkIndexable), индексируемые надписи (isClueIndexable). Неопубликованное скрывает RLS.
 */
export async function getReferenceSitemapEntries(): Promise<ReferenceSitemapEntry[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createStaticClient();
  const [marks, clues] = await Promise.all([
    fetchAllRows<SitemapMarkRow>(
      "marks.sitemap",
      (from, to) =>
        supabase
          .from("marks")
          .select(
            "slug, status, updated_at, description_ru, " +
              "maker:makers!inner(id, slug, country_code, reference_updated_at), " +
              "sources:mark_sources(source_id), images:mark_images(storage_path, sort_order)",
          )
          .order("id")
          .range(from, to),
      SITEMAP_ROW_LIMIT,
    ),
    fetchAllRows<{ slug: string; updated_at: string; explanation_ru: string | null; sources: { source_id: string }[] | null }>(
      "marks.sitemapClues",
      (from, to) =>
        supabase
          .from("dating_clues")
          .select("slug, updated_at, explanation_ru, sources:clue_sources(source_id)")
          .order("slug")
          .range(from, to),
      SITEMAP_ROW_LIMIT,
    ),
  ]);

  const histories = new Set<string>();
  const factories = new Map<string, string | null>();
  const countries = new Map<string, string | null>();
  const entries: ReferenceSitemapEntry[] = [];
  for (const m of marks) {
    if (!m.maker) continue;
    if (hasReviewedHistory(m.maker.id)) histories.add(m.maker.slug);
    const factoryDate = later(factories.get(m.maker.slug) ?? m.maker.reference_updated_at, m.updated_at);
    factories.set(m.maker.slug, factoryDate);
    const country = countryByCode(m.maker.country_code);
    if (country) countries.set(country.slug, later(countries.get(country.slug) ?? null, factoryDate));
    if (
      isMarkIndexable({
        status: m.status,
        description_ru: m.description_ru,
        sources: (m.sources ?? []) as unknown as MarkDetail["sources"],
      })
    ) {
      entries.push({
        path: `/marki/${m.maker.slug}/${m.slug}`,
        lastModified: m.updated_at,
        images: [...(m.images ?? [])]
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .map((i) => i.storage_path),
      });
    }
  }
  // Запрашиваем только проверенную подборку. Тот же допуск, что у /maker.
  const reviewed = await Promise.all([...histories].map(slug => getFactoryReference(slug)));
  for (const factory of reviewed) {
    if (factory && historyMetadata(factory)) {
      entries.push({ path: "/maker/" + factory.slug, lastModified: factories.get(factory.slug) ?? null, images: [] });
    }
  }
  for (const [slug, date] of countries) {
    entries.push({ path: `/marki/strana/${slug}`, lastModified: date, images: [] });
  }
  for (const [slug, date] of factories) {
    entries.push({ path: `/marki/${slug}`, lastModified: date, images: [] });
  }
  for (const c of clues) {
    // Тонкая надпись (isClueIndexable) — noindex, вне sitemap, как тонкая марка.
    if (!isClueIndexable({ explanation_ru: c.explanation_ru, sources: (c.sources ?? []) as unknown as ClueDetail["sources"] })) continue;
    entries.push({ path: `/marki/priznaki/${c.slug}`, lastModified: c.updated_at, images: [] });
  }
  return entries;
}
