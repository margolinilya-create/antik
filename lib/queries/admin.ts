import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { logError } from "@/lib/logger";
import type { InquiryStatus, InquiryType, ItemStatus } from "@/types/database";
import type { TestimonialInput } from "@/lib/validation/testimonial";
import type { Attribution } from "@/lib/attribution";
import { parseStoredAttribution } from "@/lib/attribution-schema";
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

export async function listAdminItems(
  f: { status?: string; q?: string; page?: number } = {},
): Promise<PageResult<AdminItemRow>> {
  if (!isSupabaseConfigured) return { rows: [], total: 0 };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, ADMIN_ITEMS_PAGE_SIZE);
  let query = supabase
    .from("items")
    .select(
      "id, slug, title_ru, status, price, currency, updated_at, images:item_images(storage_path, is_primary, sort_order)",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    // Последний ключ — уникальный: строки с одинаковым updated_at не повторяются между страницами.
    .order("id");
  if (f.status && ITEM_STATUSES.includes(f.status as ItemStatus)) query = query.eq("status", f.status);
  const like = likePattern(f.q);
  if (like) query = query.ilike("title_ru", like);
  const page = mustPage("listAdminItems", (await query.range(from, to)) as QueryResult<Record<string, unknown>[]>);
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

export async function getTaxonomyOptions(): Promise<{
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
  /** Есть в заявках из корзины с фазы 4 (0.16.0); в старых — null, резерв ищет предмет по slug. */
  item_id: string | null;
  slug: string;
  title: string;
  price: number | null;
}

/** Предмет, на который ссылается заявка (item_id или снимок корзины), — из БД, не из снимка. */
export interface LinkedItem {
  id: string;
  slug: string;
  title_ru: string;
  status: ItemStatus;
  /** Активный резерв предмета сделан по этой заявке. */
  reserved_here: boolean;
  /** Предмет продан по этой заявке («Продано» в её карточке) и сейчас в статусе «Продано». */
  sold_here: boolean;
}

export interface AdminInquiry {
  id: string;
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
  linked_items: LinkedItem[];
}

const snapshotItemSchema = z.object({
  // Снимок пишет аноним: кривой item_id не повод выкинуть предмет — он становится null,
  // а резерв найдёт предмет по slug.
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
  return {
    ...(r as object),
    items_snapshot: parseItemsSnapshot(r.items_snapshot),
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
  page?: number;
}

const INQUIRY_COLUMNS = `id, item_id, type, status, customer_name, phone, email, telegram,
  message_ru, offer_amount, admin_note, total_estimate, items_snapshot,
  source, attribution, created_at, item:items(title_ru, slug)`;

interface LinkedItemRow {
  inquiry_id: string;
  item_id: string;
  slug: string;
  title_ru: string;
  status: ItemStatus;
  reserved_here: boolean;
}

/**
 * Предметы заявок страницы — одним вызовом RPC, источник правды для резерва. Сбой RPC не прячет
 * инбокс: заявки остаются, `failed` поднимает баннер, а резерв у заявок недоступен.
 */
async function attachLinkedItems(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: AdminInquiry[],
): Promise<{ rows: AdminInquiry[]; failed: boolean }> {
  if (rows.length === 0) return { rows, failed: false };
  const { data, error } = await supabase.rpc("inquiry_linked_items", { p_inquiry_ids: rows.map((r) => r.id) });
  if (error || !Array.isArray(data)) {
    logError("inquiry_linked_items failed", { scope: "inquiryLinkedItems", code: errorCode(error) });
    return { rows, failed: true };
  }
  // Какие предметы проданы по этим заявкам («Продано»): карточка пишет «продано по этой заявке», а
  // статус заявки после продажи не уходит из «Сделки» (C-17, C-18). Сбой — как сбой RPC.
  const { data: soldRows, error: soldError } = await supabase
    .from("item_reservations")
    .select("inquiry_id, item_id")
    .in("inquiry_id", rows.map((r) => r.id))
    .eq("close_reason", "sold");
  if (soldError || !Array.isArray(soldRows)) {
    logError("inquiry sold items failed", { scope: "inquiryLinkedItems", code: errorCode(soldError) });
    return { rows, failed: true };
  }
  const sold = new Set((soldRows as { inquiry_id: string; item_id: string }[]).map((r) => `${r.inquiry_id}:${r.item_id}`));
  const byInquiry = new Map<string, LinkedItem[]>();
  for (const r of data as LinkedItemRow[]) {
    const linked: LinkedItem = {
      id: r.item_id,
      slug: r.slug,
      title_ru: r.title_ru,
      status: r.status,
      reserved_here: r.reserved_here,
      // Продан по этой заявке и всё ещё «Продано»: возвращённый в продажу предмет — уже не продажа.
      sold_here: r.status === "sold" && sold.has(`${r.inquiry_id}:${r.item_id}`),
    };
    byInquiry.set(r.inquiry_id, [...(byInquiry.get(r.inquiry_id) ?? []), linked]);
  }
  return { rows: rows.map((r) => ({ ...r, linked_items: byInquiry.get(r.id) ?? [] })), failed: false };
}

/** Страница инбокса. `linkedItemsFailed` — предметы заявок не загрузились (резерв недоступен). */
export type InquiryPage = PageResult<AdminInquiry> & { linkedItemsFailed: boolean };

export async function listInquiries(f: InquiryFilters = {}): Promise<InquiryPage> {
  if (!isSupabaseConfigured) return { rows: [], total: 0, linkedItemsFailed: false };
  const supabase = await createClient();
  const { from, to } = pageRange(f.page ?? 1, INQUIRIES_PAGE_SIZE);
  let q = supabase
    .from("inquiries")
    .select(INQUIRY_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id");
  if (f.status) q = q.eq("status", f.status);
  if (f.type) q = q.eq("type", f.type);
  const page = mustPage("listInquiries", (await q.range(from, to)) as QueryResult<Record<string, unknown>[]>);
  const linked = await attachLinkedItems(supabase, page.rows.map(toAdminInquiry));
  return { rows: linked.rows, total: page.total, linkedItemsFailed: linked.failed };
}

export async function listInquiriesForExport(
  f: Omit<InquiryFilters, "page"> = {},
): Promise<AdminInquiry[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const rows = await fetchAllRows<Record<string, unknown>>("listInquiriesForExport", (from, to) => {
    let q = supabase.from("inquiries").select(INQUIRY_COLUMNS).order("created_at", { ascending: false }).order("id");
    if (f.status) q = q.eq("status", f.status);
    if (f.type) q = q.eq("type", f.type);
    return q.range(from, to);
  });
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
    supabase
      .from("inquiries")
      .select("*", count)
      .eq("status", "new")
      .then((r) => mustCount("getDashboardCounts.newInquiries", r)),
  ]);
  const byStatus: Record<string, number> = {};
  ITEM_STATUSES.forEach((s, i) => (byStatus[s] = statusCounts[i]));
  return { byStatus, newInquiries };
}

export type AdminTestimonial = TestimonialInput & { id: string; created_at: string };

export async function listAdminTestimonials(): Promise<AdminTestimonial[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const result = await supabase
    .from("testimonials")
    .select(
      "id, created_at, author_name, author_role, text_ru, rating, source, source_url, is_verified, is_published, sort_order",
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return must("listAdminTestimonials", result) as AdminTestimonial[];
}
