import "server-only";
import { cache } from "react";
import { inquiryRange } from "@/lib/admin/inquiry-filters";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { logError } from "@/lib/logger";
import type { InquiryStatus, InquiryType, ItemStatus } from "@/types/database";
import type { TestimonialInput } from "@/lib/validation/testimonial";
import type { Attribution } from "@/lib/attribution";
import { parseStoredAttribution } from "@/lib/attribution-schema";
import type { CatalogFilters } from "@/lib/admin/catalog";
import { catalogStatuses } from "@/lib/admin/catalog";
import { likePattern } from "@/lib/admin/search";
import { orderImages } from "@/lib/images/order";
import { pageRange, type PageResult } from "@/lib/pagination";
import { isUuid } from "@/lib/admin/ids";
import { errorCode } from "@/lib/log-code";
import { fetchAllRows, must, mustMaybe, mustPage, type QueryResult } from "@/lib/queries/result";

/**
 * Чтения админки решают «сбой или пусто» так же, как витрина (`lib/queries/result.ts`, CLAUDE.md
 * §8): сбой запроса — исключение `QueryError` (одна запись в лог: scope и код), страница админки
 * показывает свой экран ошибки (`app/(admin)/admin/error.tsx`). Пустой список и «строки нет» —
 * обычный ответ. Без env — пустое значение, как раньше.
 */

/** Счётчик `select("*", { count: "exact", head: true })`: число или исключение (строк нет вовсе). */
function mustCount(scope: string, result: { count: number | null; error: QueryResult<unknown>["error"] }): number {
  return must(scope, { data: result.count, error: result.error });
}

export interface AdminItemRow {
  id: string;
  slug: string;
  title_ru: string;
  status: ItemStatus;
  price: number | null;
  currency: string;
  updated_at: string;
  image: string | null;
  makerName?: string | null;
  year_made_text?: string | null;
  era?: { name_ru: string } | null;
}

export interface TaxonomyOption {
  id: string;
  slug: string;
  name_ru: string;
}

export interface AdminItemEdit {
  id: string;
  slug: string;
  title_ru: string;
  subtitle_ru: string | null;
  description_ru: string | null;
  category_id: string | null;
  era_id: string | null;
  maker_id: string | null;
  condition: string | null;
  condition_note_ru: string | null;
  provenance_ru: string | null;
  year_made_text: string | null;
  year_made_from: number | null;
  year_made_to: number | null;
  length_mm: number | null;
  height_mm: number | null;
  width_mm: number | null;
  depth_mm: number | null;
  diameter_mm: number | null;
  weight_g: number | null;
  price: number | null;
  currency: string;
  price_on_request: boolean;
  status: ItemStatus;
  is_featured: boolean;
  published_at: string | null;
  archived_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  /** Меняется при каждом сохранении (триггер items_updated_at): ключ формы правки. */
  updated_at: string;
  material_ids: string[];
  technique_ids: string[];
  /** Марки справочника на предмете (item_marks): «Клеймо» в карточке предмета. */
  mark_ids: string[];
  images: {
    id: string;
    storage_path: string;
    alt_ru: string | null;
    width: number | null;
    height: number | null;
    sort_order: number;
    is_primary: boolean;
    /** Фото клейма: показывается и на странице марки справочника. */
    shows_mark: boolean;
  }[];
}

export const ADMIN_ITEMS_PAGE_SIZE = 50;
const ITEM_STATUSES: ItemStatus[] = ["draft", "in_stock", "reserved", "sold", "archived"];
const TASK_STATUSES: ItemStatus[] = ["draft", "in_stock", "reserved"];

function catalogQuery(
  supabase: Awaited<ReturnType<typeof createClient>>,
  f: CatalogFilters,
  head: boolean,
) {
  const fields = head ? "id" :
    "id, slug, title_ru, status, price, currency, updated_at, year_made_text, maker:makers(name_ru), era:eras(name_ru), images:item_images(storage_path, is_primary, sort_order)";
  const select = f.task === "photo" ? fields + ", photo_check:item_images()" : fields;
  let query = supabase.from("items").select(select, head ? { count: "exact", head: true } : { count: "exact" });
  if (f.status && ITEM_STATUSES.includes(f.status as ItemStatus)) query = query.eq("status", f.status);
  if (f.category && isUuid(f.category)) query = query.eq("category_id", f.category);
  if (f.maker && isUuid(f.maker)) query = query.eq("maker_id", f.maker);
  if (f.task) query = query.in("status", TASK_STATUSES);
  if (f.task === "photo") query = query.is("photo_check", null);
  if (f.task === "size") {
    for (const dimension of ["length_mm", "height_mm", "depth_mm", "width_mm", "diameter_mm"]) {
      query = query.is(dimension, null);
    }
  }
  const like = likePattern(f.q);
  return like ? query.ilike("title_ru", like) : query;
}

export async function countAdminItems(f: CatalogFilters): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const client = await createClient();
  return mustCount("countAdminItems." + (f.task ?? "") + (f.status ?? ""), await catalogQuery(client, f, true));
}

/** Выбранная вкладка получает точный итог из списка. Остальные считаются параллельно с ним. */
export async function getAdminCatalog(filters: CatalogFilters, page: number) {
  const selected = catalogStatuses.find(([status]) => status === filters.status)?.[0];
  const allowed = (status: ItemStatus) => !filters.task || TASK_STATUSES.includes(status);
  const items = selected && !allowed(selected)
    ? Promise.resolve({ rows: [], total: 0 })
    : listAdminItems({ ...filters, page });
  const counts = catalogStatuses.map(async ([status]) => {
    if (!allowed(status)) return [status, 0] as const;
    const count = status === selected ? (await items).total : await countAdminItems({ ...filters, status });
    return [status, count] as const;
  });
  const [result, entries, options] = await Promise.all([items, Promise.all(counts), getTaxonomyOptions("catalog")]);
  return { ...result, counts: Object.fromEntries(entries), options };
}

export async function listAdminItems(
  f: CatalogFilters & { page?: number; limit?: number } = {},
): Promise<PageResult<AdminItemRow>> {
  if (!isSupabaseConfigured) return { rows: [], total: 0 };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, f.limit ?? ADMIN_ITEMS_PAGE_SIZE);
  const sort = f.sort === "title" ? "title_ru" : f.sort === "oldest" || f.sort === "newest" ? "created_at" : "updated_at";
  const query = catalogQuery(supabase, f, false)
    .order(sort, { ascending: f.sort === "title" || f.sort === "oldest" })
    .order("id");
  const page = mustPage("listAdminItems", (await query.range(from, to)) as unknown as QueryResult<Record<string, unknown>[]>);
  const rows = page.rows.map((r) => {
    const imgs = (r.images as { storage_path: string; is_primary: boolean; sort_order: number }[]) ?? [];
    const cover = orderImages(imgs)[0] ?? null;
    return {
      id: r.id as string,
      slug: r.slug as string,
      title_ru: r.title_ru as string,
      status: r.status as ItemStatus,
      price: (r.price as number | null) ?? null,
      currency: r.currency as string,
      updated_at: r.updated_at as string,
      image: cover?.storage_path ?? null,
      makerName: (r.maker as { name_ru: string } | null)?.name_ru ?? null,
      year_made_text: (r.year_made_text as string | null) ?? null,
      era: (r.era as { name_ru: string } | null) ?? null,
    };
  });
  return { rows, total: page.total };
}

/** Предмет для правки: `null` — предмета нет (404); сбой БД — исключение. */
export async function getItemForEdit(id: string): Promise<AdminItemEdit | null> {
  if (!isSupabaseConfigured) return null;
  // Не-uuid в адресе — «нет такого предмета», а не ошибка Postgres 22P02.
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const result = await supabase
    .from("items")
    .select(
      `*,
       material_ids:item_materials(material_id),
       technique_ids:item_techniques(technique_id),
       mark_ids:item_marks(mark_id),
       images:item_images(id, storage_path, alt_ru, width, height, sort_order, is_primary, shows_mark)`,
    )
    .eq("id", id)
    .maybeSingle();
  const row = mustMaybe("getItemForEdit", result) as Record<string, unknown> | null;
  if (!row) return null;

  return {
    ...(row as object),
    material_ids: ((row.material_ids as { material_id: string }[]) ?? []).map(
      (m) => m.material_id,
    ),
    technique_ids: ((row.technique_ids as { technique_id: string }[]) ?? []).map(
      (t) => t.technique_id,
    ),
    mark_ids: ((row.mark_ids as { mark_id: string }[]) ?? []).map((m) => m.mark_id),
    images: orderImages((row.images as AdminItemEdit["images"]) ?? []),
  } as AdminItemEdit;
}

export async function getTaxonomyOptions(mode: "form" | "catalog" = "form"): Promise<{
  categories: TaxonomyOption[];
  eras: TaxonomyOption[];
  makers: TaxonomyOption[];
  materials: TaxonomyOption[];
  techniques: TaxonomyOption[];
}> {
  const empty = { categories: [], eras: [], makers: [], materials: [], techniques: [] };
  if (!isSupabaseConfigured) return empty;
  const supabase = await createClient();
  const sel = "id, slug, name_ru";
  // Сбой любого списка — исключение: форма с пустыми списками при сохранении сняла бы с
  // предмета категорию, эпоху, мастера, материалы и техники.
  const read = (t: TaxonomyTable) =>
    supabase
      .from(t)
      .select(sel)
      .order("sort_order")
      .then((r) => must(`getTaxonomyOptions.${t}`, r) as TaxonomyOption[]);
  if (mode === "catalog") {
    const [categories, makers] = await Promise.all([read("categories"), read("makers")]);
    return { ...empty, categories, makers };
  }
  const [categories, eras, makers, materials, techniques] = await Promise.all([
    read("categories"),
    read("eras"),
    read("makers"),
    read("materials"),
    read("techniques"),
  ]);
  return { categories, eras, makers, materials, techniques };
}

export interface InquirySnapshotItem {
  currency?: "RUB" | "USD" | "EUR";
  /** Есть в заявках из корзины с фазы 4 (0.16.0); в старых — null, резерв ищет предмет по slug. */
  item_id: string | null;
  slug: string;
  title: string;
  price: number | null;
}

/** Предмет, на который ссылается заявка (item_id или снимок корзины), — из БД, не из снимка. */
export interface LinkedItem {
  held_by?: string | null;
  image?: string | null;
  maker?: string | null;
  dating?: string | null;
  price?: number | null;
  currency?: import("@/types/database").Currency;
  prior_slugs?: string[];
  /** 0037 сверяет позиции корзины и привязку предмета по правилам записи 0036. */
  composition_verified?: boolean;
  id: string;
  slug: string;
  title_ru: string;
  status: ItemStatus;
  /** Активный резерв предмета сделан по этой заявке. */
  reserved_here: boolean;
  /** Предмет продан по этой заявке («Продано» в её карточке) и сейчас в статусе «Продано». */
  sold_here: boolean;
  /** До 0036 продажа не имела однозначной связи с последним резервом. */
  sale_needs_review?: boolean;
}

export interface AdminInquiry {
  id: string;
  inquiry_no?: number;
  item_id: string | null;
  type: string;
  status: string;
  customer_name: string;
  phone: string | null;
  email: string | null;
  telegram: string | null;
  message_ru: string | null;
  offer_amount: number | null;
  admin_note: string | null;
  total_estimate: number | null;
  items_snapshot: InquirySnapshotItem[] | null;
  source: string | null;
  attribution: Attribution | null;
  item: { title_ru: string; slug: string } | null;
  created_at: string;
  updated_at: string;
  invalid_snapshot?: boolean;
  linked_items: LinkedItem[];
}

const snapshotItemSchema = z.object({
  currency: z.enum(["RUB", "USD", "EUR"]).optional().catch(undefined),
  // Сохраняем повреждённую строку для просмотра. Принимать решение о резерве
  // по одному slug нельзя. Корректность исходного UUID проверяет БД.
  item_id: z.unknown().optional().transform((v) => (isUuid(v) ? v : null)),
  slug: z.string(),
  title: z.string(),
  // Цена — только для подписи «ориентир»; не-число не повод терять предмет из заявки.
  price: z.unknown().transform((p) => (typeof p === "number" && Number.isFinite(p) ? p : null)),
});

/**
 * Снимок корзины из jsonb: только элементы с полями, которые читает инбокс.
 * Не-массив → null, битые элементы отбрасываются.
 */
function parseItemsSnapshot(v: unknown): InquirySnapshotItem[] | null {
  if (!Array.isArray(v)) return null;
  return v.flatMap((e) => {
    const r = snapshotItemSchema.safeParse(e);
    return r.success ? [r.data] : [];
  });
}

/**
 * jsonb-колонки заявки разбираются здесь, на границе запроса: insert-политика открыта
 * анониму, и строка, записанная мимо сайта (POST /rest/v1/inquiries), не должна ронять инбокс.
 */
function toAdminInquiry(r: Record<string, unknown>): AdminInquiry {
  const snapshot = parseItemsSnapshot(r.items_snapshot);
  return {
    ...(r as object),
    items_snapshot: snapshot,
    invalid_snapshot: r.items_snapshot != null && (!Array.isArray(r.items_snapshot) || snapshot?.length !== r.items_snapshot.length),
    attribution: parseStoredAttribution(r.attribution),
    // Supabase returns the FK join as an object (or null) for a to-one relation.
    item: Array.isArray(r.item) ? (r.item[0] ?? null) : (r.item ?? null),
    linked_items: [],
  } as unknown as AdminInquiry;
}

export const INQUIRIES_PAGE_SIZE = 30;

export interface InquiryFilters {
  status?: InquiryStatus;
  type?: InquiryType;
  item?: string;
  query?: string;
  from?: string;
  to?: string;
  page?: number;
}

const INQUIRY_COLUMNS = `id, inquiry_no, item_id, type, status, customer_name, phone, email, telegram,
  message_ru, offer_amount, admin_note, total_estimate, items_snapshot,
  source, attribution, created_at, updated_at, item:items(title_ru, slug)`;

type LinkedItemRow = Omit<LinkedItem, "id"> & { inquiry_id: string; item_id: string };

/**
 * Предметы заявок страницы — одним вызовом RPC, источник правды для резерва. Сбой RPC не прячет
 * инбокс: заявки остаются, `failed` поднимает баннер, а резерв у заявок недоступен.
 */
async function attachLinkedItems(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: AdminInquiry[],
): Promise<{ rows: AdminInquiry[]; failed: boolean }> {
  if (rows.length === 0) return { rows, failed: false };
  const { data, error } = await supabase.rpc("admin_inbox_items", { p_inquiry_ids: rows.map((r) => r.id) });
  if (error || !Array.isArray(data)) {
    logError("admin_inbox_items failed", { scope: "inquiryLinkedItems", code: errorCode(error) });
    return { rows, failed: true };
  }
  // RPC читает продажи и статусы одним снимком. Историю до 0036 нельзя
  // считать доказательством текущей продажи по старой заявке.
  const byInquiry = new Map<string, LinkedItem[]>();
  for (const r of data as LinkedItemRow[]) {
    const { inquiry_id, item_id, ...item } = r;
    const linked: LinkedItem = {
      id: item_id,
      ...item,
      composition_verified: r.composition_verified === true,
      sold_here: r.status === "sold" && r.sold_here === true,
    };
    byInquiry.set(inquiry_id, [...(byInquiry.get(inquiry_id) ?? []), linked]);
  }
  return { rows: rows.map((r) => ({ ...r, linked_items: byInquiry.get(r.id) ?? [] })), failed: false };
}

/** Страница инбокса. `linkedItemsFailed` — предметы заявок не загрузились (резерв недоступен). */
export type InquiryPage = PageResult<AdminInquiry> & { linkedItemsFailed: boolean };

function inboxQuery(
  supabase: Awaited<ReturnType<typeof createClient>>,
  f: InquiryFilters,
  count?: "exact",
) {
  // У RPC select не задаёт точный счёт: он передаётся параметром самого вызова.
  let q = f.query || f.item
    ? supabase.rpc("admin_inbox_search", { p_search: f.query ?? null, p_item_id: f.item ?? null }, { count })
        .select(INQUIRY_COLUMNS)
    : supabase.from("inquiries").select(INQUIRY_COLUMNS, { count });
  const { start, end } = inquiryRange({ from: f.from, to: f.to });
  if (f.status) q = q.eq("status", f.status);
  if (f.type) q = q.eq("type", f.type);
  if (start) q = q.gte("created_at", start);
  if (end) q = q.lt("created_at", end);
  return q.order("created_at", { ascending: false }).order("id");
}

export async function inquiryCounts(f: InquiryFilters): Promise<Record<InquiryStatus, number>> {
  const counts = { new: 0, in_progress: 0, lost: 0, won: 0 };
  if (!isSupabaseConfigured) return counts;
  const supabase = await createClient();
  const { start, end } = inquiryRange({ from: f.from, to: f.to });
  const result = await supabase.rpc("admin_inbox_counts", {
    p_search: f.query ?? null, p_item_id: f.item ?? null, p_type: f.type ?? null,
    p_start: start ?? null, p_end: end ?? null,
  });
  const rows = must("inquiryCounts", result) as { status: InquiryStatus; n: number }[];
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}

export async function listInquiries(f: InquiryFilters = {}, selected?: string): Promise<InquiryPage> {
  if (!isSupabaseConfigured) return { rows: [], total: 0, linkedItemsFailed: false };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, INQUIRIES_PAGE_SIZE);
  const q = inboxQuery(supabase, f, "exact");
  const page = mustPage("listInquiries", (await q.range(from, to)) as QueryResult<Record<string, unknown>[]>);
  // Список использует только снимок и заголовки. Состав нужен открытой заявке.
  // 30 корзин по 50 позиций превысили бы предел PostgREST в 1000 строк.
  const rows = page.rows.map(toAdminInquiry);
  const target = selected === "first" ? rows.slice(0, 1) : selected ? rows.filter((r) => r.id === selected) : rows;
  const linked = await attachLinkedItems(supabase, target);
  return {
    rows: rows.map((r) => linked.rows.find((q) => q.id === r.id) ?? r),
    total: page.total,
    linkedItemsFailed: linked.failed,
  };
}

/** Ссылка из предмета или открытая заявка после смены статуса может быть за пределами списка. */
export async function getInquiry(id: string) {
  if (!isSupabaseConfigured || !isUuid(id)) return null;
  const supabase = await createClient();
  const row = mustMaybe("getInquiry", await supabase.from("inquiries").select(INQUIRY_COLUMNS).eq("id", id).maybeSingle());
  if (!row) return null;
  const linked = await attachLinkedItems(supabase, [toAdminInquiry(row)]);
  return { inquiry: linked.rows[0], failed: linked.failed };
}

export async function listInquiriesForExport(
  f: Omit<InquiryFilters, "page"> = {},
): Promise<AdminInquiry[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = await fetchAllRows<Record<string, unknown>>("listInquiriesForExport", (from, to) =>
    inboxQuery(supabase, f).range(from, to),
  );
  return rows.map(toAdminInquiry);
}

export type TaxonomyTable =
  | "categories"
  | "eras"
  | "makers"
  | "materials"
  | "techniques";

/** Tables that carry SEO landing-page fields. */
export const SEO_TAXONOMY: TaxonomyTable[] = ["categories", "eras", "makers"];

/** Tables whose landing pages have a long-form editorial body (RichText). */
export const LANDING_TAXONOMY: TaxonomyTable[] = ["categories", "eras"];

export interface TaxonomyFullRow {
  id: string;
  slug: string;
  name_ru: string;
  sort_order: number | null;
  seo_title: string | null;
  seo_description: string | null;
  intro_ru: string | null;
  body_ru: string | null;
  /** Поля бренда — только у makers; у остальных справочников null / false. */
  name_en: string | null;
  country: string | null;
  founded: string | null;
  tagline_ru: string | null;
  bio_ru: string | null;
  is_featured: boolean;
  /** Показан ли раздел на витрине — только у categories; у остальных null. */
  is_visible: boolean | null;
}

export async function getTaxonomyFull(): Promise<
  Record<TaxonomyTable, TaxonomyFullRow[]>
> {
  const empty: Record<TaxonomyTable, TaxonomyFullRow[]> = {
    categories: [],
    eras: [],
    makers: [],
    materials: [],
    techniques: [],
  };
  if (!isSupabaseConfigured) return empty;
  const supabase = await createClient();
  const tables: TaxonomyTable[] = [
    "categories",
    "eras",
    "makers",
    "materials",
    "techniques",
  ];
  const results = await Promise.all(
    tables.map((t) =>
      supabase
        .from(t)
        .select("*")
        .order("sort_order")
        .then((r) => must(`getTaxonomyFull.${t}`, r) as Record<string, unknown>[]),
    ),
  );
  const out = { ...empty };
  tables.forEach((t, i) => {
    out[t] = results[i].map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
      name_ru: r.name_ru as string,
      sort_order: (r.sort_order as number | null) ?? null,
      seo_title: (r.seo_title as string | null) ?? null,
      seo_description: (r.seo_description as string | null) ?? null,
      intro_ru: (r.intro_ru as string | null) ?? null,
      body_ru: (r.body_ru as string | null) ?? null,
      name_en: (r.name_en as string | null) ?? null,
      country: (r.country as string | null) ?? null,
      founded: (r.founded as string | null) ?? null,
      tagline_ru: (r.tagline_ru as string | null) ?? null,
      bio_ru: (r.bio_ru as string | null) ?? null,
      is_featured: r.is_featured === true,
      is_visible: typeof r.is_visible === "boolean" ? r.is_visible : null,
    }));
  });
  return out;
}

export const getNewInquiryCount = cache(async () => {
  if (!isSupabaseConfigured) return 0;
  const supabase = await createClient();
  const result = await supabase.from("inquiries").select("*", { count: "exact", head: true }).eq("status", "new");
  return mustCount("getDashboardCounts.newInquiries", result);
});

export async function getDashboardCounts(): Promise<{
  byStatus: Record<string, number>;
  newInquiries: number;
}> {
  if (!isSupabaseConfigured) return { byStatus: {}, newInquiries: 0 };
  const supabase = await createClient();
  // Только счётчики (head: строки не читаются); сбой любого — исключение, а не нули.
  const count = { count: "exact", head: true } as const;
  const [statusCounts, newInquiries] = await Promise.all([
    Promise.all(
      ITEM_STATUSES.map((s) =>
        supabase
          .from("items")
          .select("*", count)
          .eq("status", s)
          .then((r) => mustCount(`getDashboardCounts.${s}`, r)),
      ),
    ),
    getNewInquiryCount(),
  ]);
  const byStatus: Record<string, number> = {};
  ITEM_STATUSES.forEach((s, i) => (byStatus[s] = statusCounts[i]));
  return { byStatus, newInquiries };
}

export type AdminTestimonial = TestimonialInput & { id: string; created_at: string };

export async function listAdminTestimonials(unverified = false): Promise<AdminTestimonial[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  let query = supabase
    .from("testimonials")
    .select(
      "id, created_at, author_name, author_role, text_ru, rating, source, source_url, is_verified, is_published, sort_order",
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (unverified) query = query.eq("is_verified", false);
  return must("listAdminTestimonials", await query) as AdminTestimonial[];
}
