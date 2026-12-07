"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin } from "@/lib/supabase/auth";
import { revalidateItem } from "@/lib/admin/revalidate";
import { itemSchema } from "@/lib/validation/item";
import { testimonialSchema, type TestimonialInput } from "@/lib/validation/testimonial";
import { makerFieldsSchema, type MakerFieldsInput } from "@/lib/validation/taxonomy";
import { moveId, orderImages } from "@/lib/images/order";
import { slugify } from "@/lib/utils";
import { isUuid } from "@/lib/admin/ids";
import { parseInquiryStatus } from "@/lib/admin/labels";
import { pingIndexNow } from "@/lib/indexnow";
import { itemSaveErrorMessage } from "@/lib/admin/errors";
import { SEO_TAXONOMY, LANDING_TAXONOMY, type TaxonomyTable } from "@/lib/queries/admin";
import { isBlurDataUrl } from "@/lib/images/blur";
import { removeStorageFiles } from "@/lib/admin/storage";
import { IMAGE_BUCKET } from "@/lib/images/upload";
import { logError } from "@/lib/logger";
import { formatItemCount } from "@/lib/format";
import type { ItemStatus } from "@/types/database";

export interface ActionState {
  ok?: boolean;
  error?: string;
}

/** Таблицы справочников: имя таблицы приходит от клиента, в запрос идёт только из белого списка. */
const TAXONOMY_TABLES: readonly string[] = ["categories", "eras", "materials", "techniques", "makers"];
const isTaxonomyTable = (t: unknown): t is TaxonomyTable => typeof t === "string" && TAXONOMY_TABLES.includes(t);

/** Лендинг справочника (ревалидация и IndexNow); у материалов и техник лендингов нет. */
const TAXONOMY_LANDING: Partial<Record<TaxonomyTable, string>> = {
  categories: "/category/",
  eras: "/era/",
  makers: "/maker/",
};

/** Create or update an item. Hidden `id` decides which. */
export async function saveItem(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }

  const id = (formData.get("id") as string) || null;
  const parsed = itemSchema.safeParse({
    title_ru: formData.get("title_ru"),
    slug: formData.get("slug"),
    subtitle_ru: formData.get("subtitle_ru"),
    description_ru: formData.get("description_ru"),
    category_id: formData.get("category_id"),
    era_id: formData.get("era_id"),
    maker_id: formData.get("maker_id"),
    condition: formData.get("condition"),
    condition_note_ru: formData.get("condition_note_ru"),
    provenance_ru: formData.get("provenance_ru"),
    year_made_text: formData.get("year_made_text"),
    year_made_from: formData.get("year_made_from"),
    year_made_to: formData.get("year_made_to"),
    length_mm: formData.get("length_mm"),
    height_mm: formData.get("height_mm"),
    width_mm: formData.get("width_mm"),
    depth_mm: formData.get("depth_mm"),
    diameter_mm: formData.get("diameter_mm"),
    weight_g: formData.get("weight_g"),
    price: formData.get("price"),
    currency: formData.get("currency") || "RUB",
    price_on_request: formData.get("price_on_request") === "on",
    status: formData.get("status") || "draft",
    is_featured: formData.get("is_featured") === "on",
    seo_title: formData.get("seo_title"),
    seo_description: formData.get("seo_description"),
    material_ids: formData.getAll("material_ids") as string[],
    technique_ids: formData.getAll("technique_ids") as string[],
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля" };
  }
  const d = parsed.data;
  const supabase = await createClient();
  const { material_ids, technique_ids, ...itemFields } = d;
  const { data: savedId, error } = await supabase.rpc("save_item", {
    p_id: id,
    // Все поля передаём явно: save_item сохраняет отсутствующие ключи,
    // а очистка поля в форме должна дойти как явный null.
    p_item: {
      ...itemFields,
      condition: d.condition ?? null,
      slug: d.slug || slugify(d.title_ru),
    },
    p_material_ids: material_ids,
    p_technique_ids: technique_ids,
  });
  if (error || !savedId) return { error: itemSaveErrorMessage(error?.code) };
  const itemId = savedId as string;

  await revalidateItem(supabase, itemId);
  if (!id) redirect(`/admin/items/${itemId}/edit`);
  return { ok: true };
}

/** Список файлов черновика за один запрос: по умолчанию Storage отдаёт 100, у предмета столько не бывает. */
const DRAFT_FILES_LIMIT = 1000;

/**
 * Жёсткое удаление — только для черновиков, которые ни разу не были на витрине.
 * Опубликованное переводят в статус «Архив»: триггер БД запрещает удаление,
 * а старый адрес ведёт в раздел (CLAUDE.md §2.2).
 */
export async function deleteDraftItem(id: string): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(id)) return { error: "Предмет не найден" };
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("published_at, status")
    .eq("id", id)
    .single();
  const row = data as { published_at: string | null; status: ItemStatus } | null;
  if (!row) return { error: "Предмет не найден" };
  if (row.published_at || row.status !== "draft") {
    return { error: "Опубликованный предмет нельзя удалить — переведите его в статус «Архив»." };
  }
  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) return { error: "Не удалось удалить черновик" };
  // Строка уже удалена: осиротевшие файлы невидимы, а осиротевшая строка — нет.
  // Сбой с файлами — только в лог: черновик удалён, действие уводит в список.
  const prefix = `items/${id}`;
  const { data: files, error: listError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .list(prefix, { limit: DRAFT_FILES_LIMIT });
  if (listError || !files) {
    logError(listError ?? "storage list: нет ответа", { scope: "deleteDraftItem", prefix });
  } else {
    await removeStorageFiles(supabase, files.map((f) => `${prefix}/${f.name}`), "deleteDraftItem");
  }
  revalidatePath("/admin/items");
  redirect("/admin/items");
}

export async function setItemStatus(
  id: string,
  slug: string,
  status: ItemStatus,
): Promise<void> {
  await ensureAdmin();
  if (!isUuid(id)) return;
  const supabase = await createClient();

  await supabase.from("items").update({ status }).eq("id", id);
  await revalidateItem(supabase, id);
  revalidatePath("/admin/items");
}

/** Register an uploaded image (file already in Storage via the browser client). */
export async function addItemImage(input: {
  item_id: string;
  storage_path: string;
  alt_ru?: string | null;
  width?: number | null;
  height?: number | null;
  blur_data_url?: string | null;
}): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  // Enforce the path convention server-side: an image must live under its
  // own item's prefix. Prevents registering an arbitrary storage object.
  if (
    !isUuid(input.item_id) ||
    typeof input.storage_path !== "string" ||
    input.storage_path.includes("..") ||
    !input.storage_path.startsWith(`items/${input.item_id}/`)
  ) {
    return { error: "Недопустимый путь файла" };
  }
  const supabase = await createClient();

  // First image becomes primary.
  const { count } = await supabase
    .from("item_images")
    .select("id", { count: "exact", head: true })
    .eq("item_id", input.item_id);

  const { error } = await supabase.from("item_images").insert({
    item_id: input.item_id,
    storage_path: input.storage_path,
    alt_ru: input.alt_ru ?? null,
    width: input.width ?? null,
    height: input.height ?? null,
    blur_data_url: isBlurDataUrl(input.blur_data_url) ? input.blur_data_url : null,
    sort_order: count ?? 0,
    is_primary: (count ?? 0) === 0,
  });
  if (error) return { error: "Не удалось сохранить изображение" };
  await revalidateItem(supabase, input.item_id);
  revalidatePath("/admin/items");
  return { ok: true };
}

/** Строка удалена, а файл — нет: фото уже не на предмете, но открывается по прямой ссылке. */
const IMAGE_FILE_NOT_REMOVED =
  "Фото снято с предмета, но файл не удалось удалить из хранилища — он ещё открывается по прямой ссылке. Ошибка записана в журнал.";

/**
 * Сначала строка, потом файл: строка без файла — битая картинка на витрине,
 * файл без строки на сайте не виден.
 */
export async function deleteItemImage(id: string): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(id)) return { error: "Фото не найдено" };
  const supabase = await createClient();
  // Resolve the stored path from the row itself — never trust a caller path.
  const { data } = await supabase
    .from("item_images")
    .select("storage_path, item_id")
    .eq("id", id)
    .single();
  const row = data as { storage_path: string; item_id: string } | null;
  if (!row) return { error: "Фото не найдено" };
  const { error } = await supabase.from("item_images").delete().eq("id", id);
  if (error) return { error: "Не удалось удалить фото" };
  // Удалили обложку — первой становится следующая (обложка = первое фото).
  // Сбой выравнивания не отменяет удаление: порядок поправит следующая перестановка.
  const { data: rest, error: restError } = await supabase
    .from("item_images")
    .select("id, sort_order, is_primary")
    .eq("item_id", row.item_id);
  if (restError) logError(restError, { scope: "deleteItemImage", itemId: row.item_id });
  const restIds = orderImages((rest as ImageOrderRow[] | null) ?? []).map((i) => i.id);
  if (restIds.length > 0) {
    const { error: reorderError } = await supabase.rpc("reorder_item_images", {
      p_item_id: row.item_id,
      p_image_ids: restIds,
    });
    if (reorderError) logError(reorderError, { scope: "deleteItemImage", itemId: row.item_id });
  }
  const fileRemoved = await removeStorageFiles(supabase, [row.storage_path], "deleteItemImage");
  await revalidateItem(supabase, row.item_id);
  revalidatePath("/admin/items");
  return fileRemoved ? { ok: true } : { error: IMAGE_FILE_NOT_REMOVED };
}

type ImageOrderRow = { id: string; sort_order: number; is_primary: boolean };

/** Сдвиг фото на одну позицию. Первое фото — обложка (0024): порядок и обложка меняются одним RPC. */
export async function moveItemImage(
  itemId: string,
  imageId: string,
  dir: "up" | "down",
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("item_images")
    .select("id, sort_order, is_primary")
    .eq("item_id", itemId);
  const ids = orderImages((data as ImageOrderRow[] | null) ?? []).map((i) => i.id);
  const next = moveId(ids, imageId, dir);
  if (!next) return { ok: true };
  const { error } = await supabase.rpc("reorder_item_images", { p_item_id: itemId, p_image_ids: next });
  if (error) return { error: "Не удалось переставить фото" };
  await revalidateItem(supabase, itemId);
  revalidatePath("/admin/items");
  return { ok: true };
}

export async function setPrimaryImage(
  itemId: string,
  imageId: string,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_primary_image", {
    p_item_id: itemId,
    p_image_id: imageId,
  });
  if (error) return { error: "Не удалось сменить обложку" };
  await revalidateItem(supabase, itemId);
  revalidatePath("/admin/items");
  return { ok: true };
}

export async function updateInquiryStatus(
  id: string,
  status: string,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const next = parseInquiryStatus(status);
  if (!next || !isUuid(id)) return { error: "Не удалось сменить статус" };
  const supabase = await createClient();
  // «Сделка» и «Отказ» закрывают заявку: пока за ней держится предмет, статус меняют кнопки резерва,
  // иначе предмет навсегда остался бы в «Резерве» у закрытой заявки.
  if (next === "won" || next === "lost") {
    const { data: active } = await supabase
      .from("item_reservations")
      .select("id")
      .eq("inquiry_id", id)
      .is("closed_at", null)
      .limit(1);
    if (((active as unknown[] | null) ?? []).length > 0) {
      return { error: "У заявки активный резерв — нажмите «Продано» или «Снять резерв»." };
    }
  }
  const { error } = await supabase.from("inquiries").update({ status: next }).eq("id", id);
  if (error) return { error: "Не удалось сменить статус" };
  revalidatePath("/admin/inquiries");
  return { ok: true };
}

/** Save the owner's internal note on a lead. */
export async function updateInquiryNote(
  id: string,
  note: string,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("inquiries")
    .update({ admin_note: note.trim() || null })
    .eq("id", id);
  if (error) return { error: "Не удалось сохранить заметку" };
  revalidatePath("/admin/inquiries");
  return { ok: true };
}

/** Update an image's alt text (accessibility + SEO). */
export async function updateItemImageAlt(
  id: string,
  alt_ru: string,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("item_images")
    .select("item_id")
    .eq("id", id)
    .single();
  const row = data as { item_id: string } | null;
  const { error } = await supabase
    .from("item_images")
    .update({ alt_ru: alt_ru.trim() || null })
    .eq("id", id);
  if (error) return { error: "Не удалось сохранить alt-текст" };
  if (row) await revalidateItem(supabase, row.item_id);
  revalidatePath("/admin/items");
  return { ok: true };
}

export async function updateTaxonomyTerm(
  table: TaxonomyTable,
  id: string,
  values: {
    name_ru: string;
    slug?: string;
    sort_order?: number;
    seo_title?: string;
    seo_description?: string;
    intro_ru?: string;
    body_ru?: string;
    maker?: MakerFieldsInput;
  },
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isTaxonomyTable(table)) return { error: "Неизвестный справочник" };
  const name = values.name_ru.trim();
  if (name.length < 2) return { error: "Укажите название" };
  const supabase = await createClient();
  const slug = values.slug?.trim() || slugify(name);
  const patch: Record<string, unknown> = {
    name_ru: name,
    slug,
    sort_order: Number.isFinite(values.sort_order) ? values.sort_order : 0,
  };
  if (SEO_TAXONOMY.includes(table)) {
    patch.seo_title = values.seo_title?.trim() || null;
    patch.seo_description = values.seo_description?.trim() || null;
    patch.intro_ru = values.intro_ru?.trim() || null;
  }
  if (LANDING_TAXONOMY.includes(table)) {
    patch.body_ru = values.body_ru?.trim() || null;
  }
  if (table === "makers" && values.maker) {
    const maker = makerFieldsSchema.safeParse(values.maker);
    if (!maker.success) return { error: maker.error.issues[0]?.message ?? "Проверьте поля мастера" };
    Object.assign(patch, maker.data);
  }
  // Прежний slug: при переименовании сбрасываем и старый адрес лендинга (теперь он ведёт 308).
  const { data: before } = await supabase.from(table).select("slug").eq("id", id).maybeSingle();
  const oldSlug = (before as { slug: string } | null)?.slug;
  const { error } = await supabase.from(table).update(patch).eq("id", id);
  if (error) return { error: "Не удалось сохранить (возможно, дубль slug)" };
  revalidatePath("/admin/taxonomy");
  revalidatePath("/catalog");
  revalidatePath("/sitemap.xml");
  const landing = TAXONOMY_LANDING[table];
  const pages = landing ? [...new Set([slug, oldSlug])].flatMap((s) => (s ? [landing + s] : [])) : [];
  // Разделы и бренды видны на главной, бренды — ещё и списком на /brands.
  if (table === "categories" || table === "makers") pages.push("/");
  if (table === "makers") pages.push("/brands");
  for (const p of pages) revalidatePath(p);
  after(() => pingIndexNow(pages.length ? pages : ["/catalog"]));
  return { ok: true };
}

export async function deleteTaxonomyTerm(
  table: TaxonomyTable,
  id: string,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isTaxonomyTable(table)) return { error: "Неизвестный справочник" };
  if (!isUuid(id)) return { error: "Запись не найдена — обновите страницу." };
  const supabase = await createClient();
  // Адрес лендинга нужен после удаления: его страницу и сайтмап надо сбросить.
  const { data: before } = await supabase.from(table).select("slug").eq("id", id).maybeSingle();
  const slug = (before as { slug: string } | null)?.slug;
  const { error, count } = await supabase.from(table).delete({ count: "exact" }).eq("id", id);
  if (error) {
    // 23503 — триггер 0028: запись используется предметами; details — число таких строк.
    if (error.code === "23503") {
      const n = /^\d+$/.test(error.details ?? "") ? Number(error.details) : 0;
      return {
        error:
          n > 0
            ? `Нельзя удалить: запись используется (${formatItemCount(n)}). Сначала выберите для этих предметов другое значение.`
            : "Нельзя удалить: запись используется предметами. Сначала выберите для них другое значение.",
      };
    }
    logError("deleteTaxonomyTerm failed", { scope: "deleteTaxonomyTerm", code: error.code });
    return { error: "Не удалось удалить: сбой сервера. Попробуйте ещё раз." };
  }
  // 0 строк: id устарел или RLS молча отфильтровал.
  if (!count) return { error: "Запись не найдена — обновите страницу." };
  revalidatePath("/admin/taxonomy");
  revalidatePath("/catalog");
  revalidatePath("/sitemap.xml");
  const landing = TAXONOMY_LANDING[table];
  const pages = landing && slug ? [landing + slug] : [];
  if (table === "categories" || table === "makers") pages.push("/");
  if (table === "makers") pages.push("/brands");
  for (const p of pages) revalidatePath(p);
  after(() => pingIndexNow(pages.length ? pages : ["/catalog"]));
  return { ok: true };
}

export async function createTaxonomyTerm(
  table: "categories" | "eras" | "materials" | "techniques" | "makers",
  values: { name_ru: string; slug?: string },
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isTaxonomyTable(table)) return { error: "Неизвестный справочник" };
  const name = values.name_ru.trim();
  if (name.length < 2) return { error: "Укажите название" };
  const supabase = await createClient();
  const { error } = await supabase
    .from(table)
    .insert({ name_ru: name, slug: values.slug || slugify(name) });
  if (error) return { error: "Не удалось создать (возможно, дубль slug)" };
  revalidatePath("/admin/taxonomy");
  return { ok: true };
}

function testimonialRow(t: TestimonialInput) {
  return {
    author_name: t.author_name,
    author_role: t.author_role ?? null,
    text_ru: t.text_ru,
    rating: t.rating,
    source: t.source ?? null,
    source_url: t.source_url ?? null,
    is_verified: t.is_verified,
    is_published: t.is_published,
    sort_order: t.sort_order,
  };
}

function revalidateTestimonials() {
  revalidatePath("/admin/testimonials");
  // Рейтинг в JSON-LD живёт в layout витрины.
  revalidatePath("/", "layout");
}

export async function createTestimonial(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const parsed = testimonialSchema.safeParse({
    author_name: formData.get("author_name") ?? "",
    author_role: formData.get("author_role") ?? "",
    text_ru: formData.get("text_ru") ?? "",
    rating: formData.get("rating") ?? 5,
    source: formData.get("source") ?? "",
    source_url: formData.get("source_url") ?? "",
    is_verified: formData.get("is_verified") === "on",
    is_published: formData.get("is_published") === "on",
    sort_order: formData.get("sort_order") || 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля" };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").insert(testimonialRow(parsed.data));
  if (error) return { error: "Не удалось добавить отзыв" };
  revalidateTestimonials();
  return { ok: true };
}

export async function updateTestimonial(
  id: string,
  input: TestimonialInput,
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const parsed = testimonialSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля" };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("testimonials")
    .update(testimonialRow(parsed.data))
    .eq("id", id);
  if (error) return { error: "Не удалось сохранить отзыв" };
  revalidateTestimonials();
  return { ok: true };
}

export async function deleteTestimonial(id: string): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return { error: "Не удалось удалить отзыв" };
  revalidateTestimonials();
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
