import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { orIlike } from "@/lib/admin/search";
import { pageRange, type PageResult } from "@/lib/pagination";
import { must, mustMaybe, mustPage, type QueryResult } from "@/lib/queries/result";
import type { Confidence, MakerKind, MarkType, ReferenceStatus } from "@/lib/reference/types";

// Чтения админки справочника марок (план 2). Как остальные чтения админки (§10): сбой —
// QueryError и экран «Не удалось загрузить данные», «строки нет» — null.

export const MARKS_PAGE_SIZE = 50;
export const SOURCES_PAGE_SIZE = 50;

type Row = Record<string, unknown>;
const one = <T>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export interface FactoryOption {
  id: string;
  slug: string;
  name_ru: string;
  country_code: string | null;
  reference_status: ReferenceStatus;
}

export interface AdminMarkRow {
  id: string;
  slug: string;
  name_ru: string;
  year_from: number | null;
  year_to: number | null;
  is_approximate: boolean;
  status: ReferenceStatus;
  confidence: Confidence;
  description_length: number;
  source_count: number;
  updated_at: string;
  maker: FactoryOption | null;
}

export interface MarkListFilters {
  page?: number;
  q?: string;
  maker?: string;
  country?: string;
  status?: string;
  confidence?: string;
  photo?: string;
}

const STATUS = new Set(["draft", "review", "published"]);
const CONF = new Set(["high", "medium", "low"]);
const MAKER_COLS = "id, slug, name_ru, country_code, reference_status";

export async function listAdminMarks(f: MarkListFilters = {}): Promise<PageResult<AdminMarkRow>> {
  if (!isSupabaseConfigured) return { rows: [], total: 0 };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, MARKS_PAGE_SIZE);
  // !inner — чтобы фильтр по стране фабрики отсекал марки, а не только встроенную фабрику.
  const photos = f.photo === "missing" ? ", photos:mark_images()" : "";
  let q = supabase
    .from("marks")
    .select(
      `id, slug, name_ru, year_from, year_to, is_approximate, status, confidence, description_ru, updated_at,
       maker:makers!inner(${MAKER_COLS}), sources:mark_sources(source_id)${photos}`,
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .order("id");
  const search = orIlike(["name_ru", "inscription_text", "inscription_translit"], f.q);
  if (search) q = q.or(search);
  if (f.maker && /^[0-9a-f-]{36}$/i.test(f.maker)) q = q.eq("maker_id", f.maker);
  if (photos) q = q.is("photos", null);
  if (f.country && /^[A-Z]{2}$/.test(f.country)) q = q.eq("maker.country_code", f.country);
  if (f.status && STATUS.has(f.status)) q = q.eq("status", f.status);
  if (f.confidence && CONF.has(f.confidence)) q = q.eq("confidence", f.confidence);
  const page = mustPage("listAdminMarks", (await q.range(from, to)) as QueryResult<Row[]>);
  return {
    total: page.total,
    rows: page.rows.map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
      name_ru: r.name_ru as string,
      year_from: (r.year_from as number | null) ?? null,
      year_to: (r.year_to as number | null) ?? null,
      is_approximate: Boolean(r.is_approximate),
      status: r.status as ReferenceStatus,
      confidence: r.confidence as Confidence,
      description_length: ((r.description_ru as string | null) ?? "").trim().length,
      source_count: arr(r.sources).length,
      updated_at: r.updated_at as string,
      maker: one(r.maker as FactoryOption | FactoryOption[] | null),
    })),
  };
}

export interface AdminSourceLink {
  source_id: string;
  title: string;
  url: string | null;
  author: string | null;
  year: number | null;
  locator: string | null;
  supports: string[];
}

export interface AdminMarkImage {
  id: string;
  source: "commons" | "book" | "museum" | "own_upload";
  storage_path: string;
  alt_ru: string | null;
  author: string | null;
  license: string | null;
  license_url: string | null;
  source_page_url: string | null;
  sort_order: number;
}

export interface AdminMarkNote {
  id: string;
  note: string;
  created_at: string;
}

export interface AdminMark {
  id: string;
  maker_id: string;
  slug: string;
  name_ru: string;
  inscription_text: string | null;
  inscription_translation_ru: string | null;
  inscription_translit: string | null;
  mark_type: MarkType | null;
  colors: string[];
  motifs: string[];
  year_from: number | null;
  year_to: number | null;
  period_text: string | null;
  is_approximate: boolean;
  confidence: Confidence;
  placement_ru: string | null;
  description_ru: string | null;
  dating_ru: string | null;
  confusions_ru: string | null;
  fakes_ru: string | null;
  notes_ru: string | null;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  status: ReferenceStatus;
  verified_at: string | null;
  updated_at: string;
  maker: FactoryOption | null;
  sources: AdminSourceLink[];
  clues: { id: string; slug: string; phrase: string }[];
  images: AdminMarkImage[];
  notes: AdminMarkNote[];
}

export function toSourceLinks(v: unknown): AdminSourceLink[] {
  return arr<Row>(v)
    .map((l) => {
      const s = one(l.source as Row | Row[] | null);
      if (!s) return null;
      return {
        source_id: s.id as string,
        title: s.title as string,
        url: (s.url as string | null) ?? null,
        author: (s.author as string | null) ?? null,
        year: (s.year as number | null) ?? null,
        locator: (l.locator as string | null) ?? null,
        supports: arr<string>(l.supports),
      };
    })
    .filter((x): x is AdminSourceLink => x !== null)
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
}

const SOURCE_EMBED = "locator, supports, source:reference_sources(id, title, url, author, year)";

export async function getMarkForEdit(id: string): Promise<AdminMark | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const r = mustMaybe(
    "getMarkForEdit",
    (await supabase
      .from("marks")
      .select(
        `*, maker:makers(${MAKER_COLS}), sources:mark_sources(${SOURCE_EMBED}),
         clues:mark_dating_clues(clue:dating_clues(id, slug, phrase)),
         images:mark_images(id, source, storage_path, alt_ru, author, license, license_url, source_page_url, sort_order, created_at),
         notes:mark_private_notes(id, note, created_at)`,
      )
      .eq("id", id)
      .maybeSingle()) as QueryResult<Row | null>,
  );
  if (!r) return null;
  const images = arr<AdminMarkImage & { created_at: string }>(r.images).sort(
    (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
  );
  return {
    ...(r as unknown as AdminMark),
    colors: arr<string>(r.colors),
    motifs: arr<string>(r.motifs),
    maker: one(r.maker as FactoryOption | FactoryOption[] | null),
    sources: toSourceLinks(r.sources),
    clues: arr<Row>(r.clues)
      .map((c) => one(c.clue as { id: string; slug: string; phrase: string } | null))
      .filter((c): c is { id: string; slug: string; phrase: string } => c !== null),
    images: images.map((img) => ({ ...img, created_at: undefined }) as AdminMarkImage),
    notes: arr<AdminMarkNote>(r.notes).sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

export async function listFactoryOptions(): Promise<FactoryOption[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  return must(
    "listFactoryOptions",
    (await supabase.from("makers").select(MAKER_COLS).order("name_ru").order("id")) as QueryResult<FactoryOption[]>,
  );
}

export interface SourceOption {
  id: string;
  title: string;
  author: string | null;
  year: number | null;
}

export async function listSourceOptions(): Promise<SourceOption[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  return must(
    "listSourceOptions",
    (await supabase.from("reference_sources").select("id, title, author, year").order("title").order("id")) as QueryResult<
      SourceOption[]
    >,
  );
}

export async function listClueOptions(): Promise<{ id: string; phrase: string; slug: string }[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  return must(
    "listClueOptions",
    (await supabase.from("dating_clues").select("id, phrase, slug").order("phrase").order("id")) as QueryResult<
      { id: string; phrase: string; slug: string }[]
    >,
  );
}

export interface MarkOption {
  id: string;
  name_ru: string;
  status: ReferenceStatus;
  maker_name: string;
}

/** Марки для формы предмета: «Фабрика — марка», по фабрике. */
export async function listMarkOptions(): Promise<MarkOption[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = must(
    "listMarkOptions",
    (await supabase.from("marks").select("id, name_ru, status, maker:makers(name_ru)").order("name_ru").order("id")) as QueryResult<
      Row[]
    >,
  );
  return rows
    .map((r) => ({
      id: r.id as string,
      name_ru: r.name_ru as string,
      status: r.status as ReferenceStatus,
      maker_name: one(r.maker as { name_ru: string } | null)?.name_ru ?? "",
    }))
    .sort((a, b) => a.maker_name.localeCompare(b.maker_name, "ru") || a.name_ru.localeCompare(b.name_ru, "ru"));
}

// --- Источники -----------------------------------------------------------------------------

export interface AdminSource {
  id: string;
  title: string;
  author: string | null;
  year: number | null;
  publisher: string | null;
  url: string | null;
  kind: string;
  reliability: string;
  uses: number;
}

export async function listAdminSources(f: { page?: number; q?: string } = {}): Promise<PageResult<AdminSource>> {
  if (!isSupabaseConfigured) return { rows: [], total: 0 };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, SOURCES_PAGE_SIZE);
  let q = supabase
    .from("reference_sources")
    .select(
      "id, title, author, year, publisher, url, kind, reliability, " +
      "m:mark_sources(count), f:maker_sources(count), c:clue_sources(count), g:glossary_sources(count)",
      { count: "exact" },
    )
    .order("title")
    .order("id");
  const search = orIlike(["title", "author"], f.q);
  if (search) q = q.or(search);
  const page = mustPage("listAdminSources", (await q.range(from, to)) as QueryResult<Row[]>);
  const n = (v: unknown) => Number(one(v as { count: number }[] | null)?.count ?? 0);
  return {
    total: page.total,
    rows: page.rows.map((r) => ({
      id: r.id as string,
      title: r.title as string,
      author: (r.author as string | null) ?? null,
      year: (r.year as number | null) ?? null,
      publisher: (r.publisher as string | null) ?? null,
      url: (r.url as string | null) ?? null,
      kind: r.kind as string,
      reliability: r.reliability as string,
      uses: n(r.m) + n(r.f) + n(r.c) + n(r.g),
    })),
  };
}

// --- Датирующие надписи --------------------------------------------------------------------

export interface AdminClueRow {
  id: string;
  slug: string;
  phrase: string;
  year_from: number | null;
  year_to: number | null;
  status: ReferenceStatus;
  confidence: Confidence;
  explanation_length: number;
  source_count: number;
}

export async function listAdminClues(): Promise<AdminClueRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = must(
    "listAdminClues",
    (await supabase
      .from("dating_clues")
      .select("id, slug, phrase, year_from, year_to, status, confidence, explanation_ru, sources:clue_sources(source_id)")
      .order("sort_order")
      .order("phrase")
      .order("id")) as QueryResult<Row[]>,
  );
  return rows.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    phrase: r.phrase as string,
    year_from: (r.year_from as number | null) ?? null,
    year_to: (r.year_to as number | null) ?? null,
    status: r.status as ReferenceStatus,
    confidence: r.confidence as Confidence,
    explanation_length: ((r.explanation_ru as string | null) ?? "").trim().length,
    source_count: arr(r.sources).length,
  }));
}

export interface AdminClue {
  id: string;
  slug: string;
  phrase: string;
  year_from: number | null;
  year_to: number | null;
  explanation_ru: string | null;
  confidence: Confidence;
  status: ReferenceStatus;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  updated_at: string;
  sources: AdminSourceLink[];
}

export async function getClueForEdit(id: string): Promise<AdminClue | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const r = mustMaybe(
    "getClueForEdit",
    (await supabase
      .from("dating_clues")
      .select(`*, sources:clue_sources(${SOURCE_EMBED})`)
      .eq("id", id)
      .maybeSingle()) as QueryResult<Row | null>,
  );
  if (!r) return null;
  return { ...(r as unknown as AdminClue), sources: toSourceLinks(r.sources) };
}

// --- Фабрики -------------------------------------------------------------------------------

export interface AdminFactoryRow extends FactoryOption {
  kind: MakerKind;
  show_in_store: boolean;
  mark_count: number;
}

export async function listAdminFactories(): Promise<AdminFactoryRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = must(
    "listAdminFactories",
    (await supabase
      .from("makers")
      .select(`${MAKER_COLS}, kind, show_in_store, marks(count)`)
      .order("name_ru")
      .order("id")) as QueryResult<Row[]>,
  );
  return rows.map((r) => ({
    ...(r as unknown as FactoryOption),
    kind: r.kind as MakerKind,
    show_in_store: Boolean(r.show_in_store),
    mark_count: Number(one(r.marks as { count: number }[] | null)?.count ?? 0),
  }));
}

export interface AdminFactory extends AdminFactoryRow {
  name_original: string | null;
  city: string | null;
  active_from: number | null;
  active_to: number | null;
  reference_updated_at: string | null;
  updated_at: string | null;
  history: string | null;
  sources: AdminSourceLink[];
  relations: { id: string; relation: string; year: number | null; note_ru: string | null; to: FactoryOption | null }[];
}

export async function getFactoryForEdit(id: string): Promise<AdminFactory | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const r = mustMaybe(
    "getFactoryForEdit",
    (await supabase
      .from("makers")
      .select(
        `${MAKER_COLS}, kind, show_in_store, name_original, city, active_from, active_to, reference_updated_at,
         marks(count), text:maker_reference_texts(body_ru, updated_at),
         sources:maker_sources(${SOURCE_EMBED}),
         relations:maker_relations!maker_relations_from_maker_id_fkey(id, relation, year, note_ru,
           to:makers!maker_relations_to_maker_id_fkey(${MAKER_COLS}))`,
      )
      .eq("id", id)
      .maybeSingle()) as QueryResult<Row | null>,
  );
  if (!r) return null;
  const text = one(r.text as { body_ru: string; updated_at: string } | { body_ru: string; updated_at: string }[] | null);
  return {
    ...(r as unknown as AdminFactory),
    show_in_store: Boolean(r.show_in_store),
    mark_count: Number(one(r.marks as { count: number }[] | null)?.count ?? 0),
    history: text?.body_ru ?? null,
    updated_at: text?.updated_at ?? null,
    sources: toSourceLinks(r.sources),
    relations: arr<Row>(r.relations).map((x) => ({
      id: x.id as string,
      relation: x.relation as string,
      year: (x.year as number | null) ?? null,
      note_ru: (x.note_ru as string | null) ?? null,
      to: one(x.to as FactoryOption | FactoryOption[] | null),
    })),
  };
}

// --- Словарь (/slovar, 0032) ------------------------------------------------------------------

export interface AdminGlossaryRow {
  id: string;
  slug: string;
  term_ru: string;
  status: ReferenceStatus;
  body_length: number;
  source_count: number;
}

export async function listAdminGlossary(): Promise<AdminGlossaryRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = must(
    "listAdminGlossary",
    (await supabase
      .from("glossary_terms")
      .select("id, slug, term_ru, status, body_ru, sources:glossary_sources(source_id)")
      .order("term_ru")
      .order("id")) as QueryResult<Row[]>,
  );
  return rows.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    term_ru: r.term_ru as string,
    status: r.status as ReferenceStatus,
    body_length: ((r.body_ru as string | null) ?? "").trim().length,
    source_count: arr(r.sources).length,
  }));
}

export interface AdminGlossaryTerm {
  id: string;
  slug: string;
  term_ru: string;
  term_original: string | null;
  short_def_ru: string | null;
  body_ru: string | null;
  material_id: string | null;
  technique_id: string | null;
  status: ReferenceStatus;
  verified_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  updated_at: string;
  sources: AdminSourceLink[];
}

export async function getGlossaryTermForEdit(id: string): Promise<AdminGlossaryTerm | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const r = mustMaybe(
    "getGlossaryTermForEdit",
    (await supabase
      .from("glossary_terms")
      .select(`*, sources:glossary_sources(${SOURCE_EMBED})`)
      .eq("id", id)
      .maybeSingle()) as QueryResult<Row | null>,
  );
  if (!r) return null;
  return { ...(r as unknown as AdminGlossaryTerm), sources: toSourceLinks(r.sources) };
}

export interface TaxonomyOption {
  id: string;
  name_ru: string;
}

/** Материалы и техники каталога — для привязки термина словаря. */
export async function listMaterialAndTechniqueOptions(): Promise<{ materials: TaxonomyOption[]; techniques: TaxonomyOption[] }> {
  if (!isSupabaseConfigured) return { materials: [], techniques: [] };
  const supabase = await createClient();
  const [materials, techniques] = await Promise.all([
    supabase.from("materials").select("id, name_ru").order("sort_order").order("name_ru").order("id"),
    supabase.from("techniques").select("id, name_ru").order("sort_order").order("name_ru").order("id"),
  ]);
  return {
    materials: must("listMaterialOptions", materials as QueryResult<TaxonomyOption[]>),
    techniques: must("listTechniqueOptions", techniques as QueryResult<TaxonomyOption[]>),
  };
}
