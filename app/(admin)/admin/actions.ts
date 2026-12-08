"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin } from "@/lib/supabase/auth";
import { revalidateItem, type ItemBefore } from "@/lib/admin/revalidate";
import { GLOSSARY_TEMPLATE, makerTermPaths } from "@/lib/admin/reference";
import { applyPaths } from "@/lib/admin/reference-server";
import { itemSchema } from "@/lib/validation/item";
import { testimonialSchema, type TestimonialInput } from "@/lib/validation/testimonial";
import { makerFieldsSchema, type MakerFieldsInput } from "@/lib/validation/taxonomy";
import { moveId, orderImages } from "@/lib/images/order";
import { fieldErrorsOf } from "@/lib/validation/text";
import { SLUG_ERROR, parseSlugInput, slugFromTitle } from "@/lib/validation/slug";
import { isUuid } from "@/lib/admin/ids";
import { parseInquiryStatus } from "@/lib/admin/labels";
import { pingIndexNow } from "@/lib/indexnow";
import { isExpectedFailure, itemSaveError, taxonomySaveErrorMessage, violatedConstraint } from "@/lib/admin/errors";
import { SEO_TAXONOMY, LANDING_TAXONOMY, type TaxonomyTable } from "@/lib/queries/admin";
import { isBlurDataUrl } from "@/lib/images/blur";
import { removeStorageFiles } from "@/lib/admin/storage";
import { IMAGE_BUCKET } from "@/lib/images/upload";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import { formatItemCount, formatMarkCount } from "@/lib/format";
import { safeNextPath } from "@/lib/safe-next-path";
import type { ItemStatus } from "@/types/database";

export interface ActionState {
  ok?: boolean;
  error?: string;
  /** Поле формы → текст ошибки: форма показывает его у самого поля (форма предмета). */
  fieldErrors?: Record<string, string>;
  /** Ссылки к тексту ошибки: отказ удаления справочника называет предметы (C-12). */
  links?: { href: string; label: string }[];
}

/** «Строки нет»: устаревший id, чужая запись под RLS или неверный id из клиента. */
const ITEM_NOT_FOUND = "Предмет не найден — обновите страницу.";
const INQUIRY_NOT_FOUND = "Заявка не найдена — обновите страницу.";
const IMAGE_NOT_FOUND = "Фото не найдено — обновите страницу.";
const TERM_NOT_FOUND = "Запись не найдена — обновите страницу.";
const TESTIMONIAL_NOT_FOUND = "Отзыв не найден — обновите страницу.";

/**
 * PostgREST не считает ошибкой update / delete, который не задел ни одной строки (RLS, устаревший id):
 * такие действия просят точное число строк ({ count: "exact" }) и при нуле отвечают «не найден…».
 * В журнал — только неожиданные сбои (lib/admin/errors.ts), и только scope и код.
 */
const unexpected = (error: unknown): boolean => !isExpectedFailure(errorCode(error));

/** Таблицы справочников: имя таблицы приходит от клиента, в запрос идёт только из белого списка. */
const TAXONOMY_TABLES: readonly string[] = ["categories", "eras", "materials", "techniques", "makers"];
const isTaxonomyTable = (t: unknown): t is TaxonomyTable => typeof t === "string" && TAXONOMY_TABLES.includes(t);

/** Лендинг справочника (ревалидация и IndexNow); у материалов и техник лендингов нет. */
const TAXONOMY_LANDING: Partial<Record<TaxonomyTable, string>> = {
  categories: "/category/",
  eras: "/era/",
  makers: "/maker/",
};

/**
 * Колонка «Разделы» в подвале витрины (`listFooterCategories`) есть на каждой ISR-странице:
 * правка, создание или удаление раздела сбрасывает layout витрины целиком.
 */
function revalidateFooterSections(table: TaxonomyTable): void {
  if (table === "categories") revalidatePath("/", "layout");
}

/** Поля предмета для `ItemBefore` (чтение до сохранения): адрес, статус, раздел, эпоха, мастер. */
const ITEM_BEFORE_SELECT = "slug, status, category:categories(slug), era:eras(slug), maker:makers(slug)";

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
  // id приходит из формы: не uuid — ни чтения до сохранения, ни save_item.
  if (id !== null && !isUuid(id)) return { error: ITEM_NOT_FOUND };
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
    const fieldErrors = fieldErrorsOf(parsed.error.issues);
    const messages = Object.values(fieldErrors);
    // Одно поле — его текст и у кнопки; несколько — сводка у кнопки, тексты у полей.
    const error = messages.length === 1 ? messages[0] : `Проверьте отмеченные поля (${messages.length}).`;
    return { error, fieldErrors };
  }
  const d = parsed.data;
  // Пустой адрес — из названия; название без букв и цифр адреса не даёт.
  const slug = d.slug ?? slugFromTitle(d.title_ru);
  if (!slug) return { error: SLUG_ERROR, fieldErrors: { slug: SLUG_ERROR } };
  const supabase = await createClient();
  const { material_ids, technique_ids, ...itemFields } = d;
  // Адрес, раздел, эпоха и мастер до сохранения: при смене slug старая карточка и прежние лендинги
  // сбрасываются, IndexNow узнаёт и старый адрес (308). Не прочитали — только журнал: сохранение
  // важнее сброса и пинга.
  let before: ItemBefore | null = null;
  if (id) {
    const { data, error: beforeError } = await supabase.from("items").select(ITEM_BEFORE_SELECT).eq("id", id).maybeSingle();
    // Своё сообщение: сбой этого чтения не путается в журнале с отказом самого сохранения.
    if (beforeError) logError("saveItem prefetch failed", { scope: "saveItem", code: errorCode(beforeError) });
    before = (data as ItemBefore | null) ?? null;
  }
  const { data: savedId, error } = await supabase.rpc("save_item", {
    p_id: id,
    // Все поля передаём явно: save_item сохраняет отсутствующие ключи,
    // а очистка поля в форме должна дойти как явный null.
    p_item: {
      ...itemFields,
      condition: d.condition ?? null,
      slug,
    },
    p_material_ids: material_ids,
    p_technique_ids: technique_ids,
  });
  if (error || !savedId) {
    const failure = itemSaveError(error);
    // CHECK без известного поля — ограничение, о котором форма не знает: в журнал, как сбой.
    const unknownCheck = errorCode(error) === "23514" && !failure.field;
    if (unexpected(error) || unknownCheck) logError("saveItem failed", { scope: "saveItem", code: errorCode(error) });
    return failure.field ? { error: failure.error, fieldErrors: { [failure.field]: failure.error } } : { error: failure.error };
  }
  const itemId = savedId as string;

  await revalidateItem(supabase, itemId, before);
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
  if (!isUuid(id)) return { error: ITEM_NOT_FOUND };
  const supabase = await createClient();
  const { data, error: readError } = await supabase
    .from("items")
    .select("published_at, status")
    .eq("id", id)
    .maybeSingle();
  if (readError) {
    logError("deleteDraftItem failed", { scope: "deleteDraftItem", code: errorCode(readError) });
    return { error: "Не удалось удалить черновик" };
  }
  const row = data as { published_at: string | null; status: ItemStatus } | null;
  if (!row) return { error: ITEM_NOT_FOUND };
  if (row.published_at || row.status !== "draft") {
    return { error: "Опубликованный предмет нельзя удалить — переведите его в статус «Архив»." };
  }
  const { error, count } = await supabase.from("items").delete({ count: "exact" }).eq("id", id);
  if (error) {
    if (unexpected(error)) logError("deleteDraftItem failed", { scope: "deleteDraftItem", code: errorCode(error) });
    return { error: "Не удалось удалить черновик" };
  }
  if (!count) return { error: ITEM_NOT_FOUND };
  // Строка уже удалена: осиротевшие файлы невидимы, а осиротевшая строка — нет.
  // Сбой с файлами — только в лог: черновик удалён, действие уводит в список.
  const prefix = `items/${id}`;
  const { data: files, error: listError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .list(prefix, { limit: DRAFT_FILES_LIMIT });
  if (listError || !files) {
    logError("deleteDraftItem failed", { scope: "deleteDraftItem", code: errorCode(listError) });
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
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(id)) return { error: ITEM_NOT_FOUND };
  const supabase = await createClient();

  const { error, count } = await supabase.from("items").update({ status }, { count: "exact" }).eq("id", id);
  if (error) {
    if (unexpected(error)) logError("setItemStatus failed", { scope: "setItemStatus", code: errorCode(error) });
    return { error: "Не удалось сменить статус. Попробуйте ещё раз." };
  }
  if (!count) return { error: ITEM_NOT_FOUND };
  await revalidateItem(supabase, id);
  revalidatePath("/admin/items");
  return { ok: true };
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

  // First image becomes primary. Без числа фото новое молча стало бы обложкой — не вставляем.
  const { count, error: countError } = await supabase
    .from("item_images")
    .select("id", { count: "exact", head: true })
    .eq("item_id", input.item_id);
  if (countError) {
    logError("addItemImage failed", { scope: "addItemImage", code: errorCode(countError) });
    return { error: "Не удалось сохранить изображение" };
  }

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
  if (error) {
    if (unexpected(error)) logError("addItemImage failed", { scope: "addItemImage", code: errorCode(error) });
    return { error: "Не удалось сохранить изображение" };
  }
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
  if (!isUuid(id)) return { error: IMAGE_NOT_FOUND };
  const supabase = await createClient();
  // Resolve the stored path from the row itself — never trust a caller path.
  const { data, error: readError } = await supabase
    .from("item_images")
    .select("storage_path, item_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) {
    logError("deleteItemImage failed", { scope: "deleteItemImage", code: errorCode(readError) });
    return { error: "Не удалось удалить фото" };
  }
  const row = data as { storage_path: string; item_id: string } | null;
  if (!row) return { error: IMAGE_NOT_FOUND };
  const { error, count } = await supabase.from("item_images").delete({ count: "exact" }).eq("id", id);
  if (error) {
    if (unexpected(error)) logError("deleteItemImage failed", { scope: "deleteItemImage", code: errorCode(error) });
    return { error: "Не удалось удалить фото" };
  }
  // Строка не удалена — файл не трогаем: иначе на витрине осталось бы битое фото.
  if (!count) return { error: IMAGE_NOT_FOUND };
  // Удалили обложку — первой становится следующая (обложка = первое фото).
  // Сбой выравнивания не отменяет удаление: порядок поправит следующая перестановка.
  const { data: rest, error: restError } = await supabase
    .from("item_images")
    .select("id, sort_order, is_primary")
    .eq("item_id", row.item_id);
  if (restError) logError("deleteItemImage failed", { scope: "deleteItemImage", code: errorCode(restError) });
  const restIds = orderImages((rest as ImageOrderRow[] | null) ?? []).map((i) => i.id);
  if (restIds.length > 0) {
    const { error: reorderError } = await supabase.rpc("reorder_item_images", {
      p_item_id: row.item_id,
      p_image_ids: restIds,
    });
    if (reorderError) logError("deleteItemImage failed", { scope: "deleteItemImage", code: errorCode(reorderError) });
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
  if (!isUuid(itemId) || !isUuid(imageId)) return { error: IMAGE_NOT_FOUND };
  const supabase = await createClient();
  const { data, error: readError } = await supabase
    .from("item_images")
    .select("id, sort_order, is_primary")
    .eq("item_id", itemId);
  if (readError) {
    logError("moveItemImage failed", { scope: "moveItemImage", code: errorCode(readError) });
    return { error: "Не удалось переставить фото" };
  }
  const ids = orderImages((data as ImageOrderRow[] | null) ?? []).map((i) => i.id);
  if (!ids.includes(imageId)) return { error: IMAGE_NOT_FOUND };
  const next = moveId(ids, imageId, dir);
  if (!next) return { ok: true };
  const { error } = await supabase.rpc("reorder_item_images", { p_item_id: itemId, p_image_ids: next });
  if (error) {
    if (unexpected(error)) logError("moveItemImage failed", { scope: "moveItemImage", code: errorCode(error) });
    return { error: "Не удалось переставить фото" };
  }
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
  if (!isUuid(id)) return { error: INQUIRY_NOT_FOUND };
  const next = parseInquiryStatus(status);
  if (!next) return { error: "Не удалось сменить статус" };
  const supabase = await createClient();
  // После «Продано» (предметы проданы по этой заявке и всё ещё «Проданы») статус остаётся «Сделка»
  // (C-18): «Отказ» или «Новая» превратили бы продажу в потерянную сделку с проданными предметами.
  // Владелец вернул предмет в продажу (статус предмета уже не «Продано») — продажа отменена, заявка
  // снова свободна.
  if (next !== "won") {
    const { data: sold, error: soldError } = await supabase
      .from("item_reservations")
      .select("id, items!inner(status)")
      .eq("inquiry_id", id)
      .eq("close_reason", "sold")
      .eq("items.status", "sold")
      .limit(1);
    if (soldError) {
      logError("updateInquiryStatus failed", { scope: "updateInquiryStatus", code: errorCode(soldError) });
      return { error: "Не удалось проверить резерв заявки. Попробуйте ещё раз." };
    }
    if (((sold as unknown[] | null) ?? []).length > 0) {
      return { error: "Предметы проданы по этой заявке — статус остаётся «Сделка»." };
    }
  }
  // «Сделка» и «Отказ» закрывают заявку: пока за ней держится предмет, статус меняют кнопки резерва,
  // иначе предмет навсегда остался бы в «Резерве» у закрытой заявки.
  if (next === "won" || next === "lost") {
    const { data: active, error: guardError } = await supabase
      .from("item_reservations")
      .select("id")
      .eq("inquiry_id", id)
      .is("closed_at", null)
      .limit(1);
    // Резерв не проверен — статус не меняем: закрытая заявка могла бы навсегда держать предмет.
    if (guardError) {
      logError("updateInquiryStatus failed", { scope: "updateInquiryStatus", code: errorCode(guardError) });
      return { error: "Не удалось проверить резерв заявки. Попробуйте ещё раз." };
    }
    if (((active as unknown[] | null) ?? []).length > 0) {
      return { error: "У заявки активный резерв — нажмите «Продано» или «Снять резерв»." };
    }
  }
  const { error, count } = await supabase.from("inquiries").update({ status: next }, { count: "exact" }).eq("id", id);
  if (error) {
    if (unexpected(error)) logError("updateInquiryStatus failed", { scope: "updateInquiryStatus", code: errorCode(error) });
    return { error: "Не удалось сменить статус" };
  }
  if (!count) return { error: INQUIRY_NOT_FOUND };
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
  if (!isUuid(id)) return { error: INQUIRY_NOT_FOUND };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("inquiries")
    .update({ admin_note: note.trim() || null }, { count: "exact" })
    .eq("id", id);
  if (error) {
    if (unexpected(error)) logError("updateInquiryNote failed", { scope: "updateInquiryNote", code: errorCode(error) });
    return { error: "Не удалось сохранить заметку" };
  }
  if (!count) return { error: INQUIRY_NOT_FOUND };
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
  if (!isUuid(id)) return { error: IMAGE_NOT_FOUND };
  const supabase = await createClient();
  // Изменённая строка сама говорит, чей это предмет: пустой ответ — фото нет (или RLS).
  const { data, error } = await supabase
    .from("item_images")
    .update({ alt_ru: alt_ru.trim() || null })
    .eq("id", id)
    .select("item_id");
  if (error) {
    if (unexpected(error)) logError("updateItemImageAlt failed", { scope: "updateItemImageAlt", code: errorCode(error) });
    return { error: "Не удалось сохранить alt-текст" };
  }
  const row = ((data as { item_id: string }[] | null) ?? [])[0];
  if (!row) return { error: IMAGE_NOT_FOUND };
  await revalidateItem(supabase, row.item_id);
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
    /** Показан ли раздел на витрине — только categories (C-11). */
    is_visible?: boolean;
  },
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isTaxonomyTable(table)) return { error: "Неизвестный справочник" };
  if (!isUuid(id)) return { error: TERM_NOT_FOUND };
  const name = values.name_ru.trim();
  if (name.length < 2) return { error: "Укажите название" };
  const typed = parseSlugInput(values.slug);
  if (typed.error !== undefined) return { error: typed.error };
  const slug = typed.slug ?? slugFromTitle(name);
  if (!slug) return { error: SLUG_ERROR };
  const supabase = await createClient();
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
  if (table === "categories" && typeof values.is_visible === "boolean") patch.is_visible = values.is_visible;
  if (table === "makers" && values.maker) {
    const maker = makerFieldsSchema.safeParse(values.maker);
    if (!maker.success) return { error: maker.error.issues[0]?.message ?? "Проверьте поля мастера" };
    Object.assign(patch, maker.data);
  }
  // Прежний slug: при переименовании сбрасываем и старый адрес лендинга (теперь он ведёт 308).
  // Не прочитали — только лог: правка важнее, старый адрес догонит плановая ревалидация.
  const { data: before, error: beforeError } = await supabase.from(table).select("slug").eq("id", id).maybeSingle();
  if (beforeError) logError("updateTaxonomyTerm failed", { scope: "updateTaxonomyTerm", code: errorCode(beforeError) });
  const oldSlug = (before as { slug: string } | null)?.slug;
  const { error, count } = await supabase.from(table).update(patch, { count: "exact" }).eq("id", id);
  if (error) {
    if (unexpected(error)) logError("updateTaxonomyTerm failed", { scope: "updateTaxonomyTerm", code: errorCode(error) });
    return { error: taxonomySaveErrorMessage(errorCode(error), "сохранить", violatedConstraint(error)) };
  }
  if (!count) return { error: TERM_NOT_FOUND };
  revalidatePath("/admin/taxonomy");
  revalidatePath("/catalog");
  revalidatePath("/sitemap.xml");
  const landing = TAXONOMY_LANDING[table];
  const pages = landing ? [...new Set([slug, oldSlug])].flatMap((s) => (s ? [landing + s] : [])) : [];
  // Разделы и бренды видны на главной, бренды — ещё и списком на /brands.
  if (table === "categories" || table === "makers") pages.push("/");
  if (table === "makers") pages.push("/brands");
  for (const p of pages) revalidatePath(p);
  // Мастер — ещё и фабрика справочника марок: её страницы, марки и страны показывают имя и адрес.
  if (table === "makers") applyPaths(makerTermPaths([slug, oldSlug]));
  revalidateGlossaryTerms(table);
  revalidateFooterSections(table);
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
      const links = await termUsers(supabase, table, id);
      const list = links.length > 0 ? (n > links.length ? " Например:" : ":") : ".";
      return {
        error:
          n > 0
            ? `Нельзя удалить: запись используется (${formatItemCount(n)}). Сначала выберите для этих предметов другое значение${list}`
            : `Нельзя удалить: запись используется предметами. Сначала выберите для них другое значение${list}`,
        ...(links.length > 0 ? { links } : {}),
      };
    }
    if (error.code === "42501") return { error: taxonomySaveErrorMessage("42501", "удалить") };
    // RF001 — триггер 0031: у фабрики есть марки справочника; details — их число.
    if (error.code === "RF001") {
      const n = /^\d+$/.test(error.details ?? "") ? Number(error.details) : 0;
      return {
        error: `Нельзя удалить: у фабрики ${n > 0 ? formatMarkCount(n) : "есть марки"} в справочнике марок. Сначала удалите их или перенесите на другую фабрику.`,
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
  revalidateGlossaryTerms(table);
  revalidateFooterSections(table);
  after(() => pingIndexNow(pages.length ? pages : ["/catalog"]));
  return { ok: true };
}

/** Термин словаря показывает название материала или техники и ссылку на каталог по его адресу. */
function revalidateGlossaryTerms(table: TaxonomyTable): void {
  if (table === "materials" || table === "techniques") revalidatePath(GLOSSARY_TEMPLATE, "page");
}

/** Сколько предметов назвать в отказе удаления справочника. */
const TERM_USERS_LIMIT = 5;

/**
 * Предметы (до пяти), которые используют запись справочника, — ссылками на их редактирование
 * (C-12): владелец найдёт и архивный предмет, которого не видно на витрине. Не прочитали — без
 * ссылок (в журнал): отказ удаления от этого не меняется.
 */
async function termUsers(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: TaxonomyTable,
  id: string,
): Promise<{ href: string; label: string }[]> {
  type Row = { id: string; title_ru: string };
  let rows: Row[] = [];
  if (table === "materials" || table === "techniques") {
    const link = table === "materials" ? "item_materials" : "item_techniques";
    const column = table === "materials" ? "material_id" : "technique_id";
    const { data, error } = await supabase.from(link).select("item:items(id, title_ru)").eq(column, id).limit(TERM_USERS_LIMIT);
    if (error) {
      logError("deleteTaxonomyTerm users failed", { scope: "deleteTaxonomyTerm", code: errorCode(error) });
      return [];
    }
    rows = ((data as { item: Row | Row[] | null }[] | null) ?? []).flatMap((r) =>
      Array.isArray(r.item) ? r.item : r.item ? [r.item] : [],
    );
  } else {
    const column = table === "categories" ? "category_id" : table === "eras" ? "era_id" : "maker_id";
    const { data, error } = await supabase
      .from("items")
      .select("id, title_ru")
      .eq(column, id)
      .order("title_ru")
      .limit(TERM_USERS_LIMIT);
    if (error) {
      logError("deleteTaxonomyTerm users failed", { scope: "deleteTaxonomyTerm", code: errorCode(error) });
      return [];
    }
    rows = (data as Row[] | null) ?? [];
  }
  return rows.map((r) => ({ href: `/admin/items/${r.id}/edit`, label: r.title_ru }));
}

/**
 * Новая запись справочника — последней по порядку. Раздел (categories) — скрытым, если владелец не
 * выбрал иначе (C-11): пустой раздел не появляется плиткой на главной и в подвале. Мастер — сразу в
 * /brands и в блоке мастеров главной (C-14).
 */
export async function createTaxonomyTerm(
  table: "categories" | "eras" | "materials" | "techniques" | "makers",
  values: { name_ru: string; slug?: string; is_visible?: boolean },
): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isTaxonomyTable(table)) return { error: "Неизвестный справочник" };
  const name = values.name_ru.trim();
  if (name.length < 2) return { error: "Укажите название" };
  const typed = parseSlugInput(values.slug);
  if (typed.error !== undefined) return { error: typed.error };
  const slug = typed.slug ?? slugFromTitle(name);
  if (!slug) return { error: SLUG_ERROR };
  const supabase = await createClient();
  const { data: last, error: lastError } = await supabase
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: false, nullsFirst: false })
    .limit(1);
  if (lastError) {
    logError("createTaxonomyTerm failed", { scope: "createTaxonomyTerm", code: errorCode(lastError) });
    return { error: "Не удалось создать: сбой сервера. Попробуйте ещё раз." };
  }
  const maxOrder = ((last as { sort_order: number | null }[] | null) ?? [])[0]?.sort_order;
  const row: Record<string, unknown> = {
    name_ru: name,
    slug,
    sort_order: typeof maxOrder === "number" ? maxOrder + 1 : 0,
  };
  if (table === "categories") row.is_visible = values.is_visible === true;
  const { error } = await supabase.from(table).insert(row);
  if (error) {
    if (unexpected(error)) logError("createTaxonomyTerm failed", { scope: "createTaxonomyTerm", code: errorCode(error) });
    // В форме добавления поля адреса нет: занятый адрес — это то же название (C-20).
    if (errorCode(error) === "23505" && !values.slug) return { error: `Такое значение уже есть: «${name}».` };
    return { error: taxonomySaveErrorMessage(errorCode(error), "создать", violatedConstraint(error)) };
  }
  revalidatePath("/admin/taxonomy");
  // Мастер виден списком на /brands и в блоке мастеров главной; раздел — плиткой на главной.
  if (table === "makers" || table === "categories") revalidatePath("/");
  if (table === "makers") revalidatePath("/brands");
  revalidateFooterSections(table);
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
  if (error) {
    if (unexpected(error)) logError("createTestimonial failed", { scope: "createTestimonial", code: errorCode(error) });
    return { error: "Не удалось добавить отзыв" };
  }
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
  if (!isUuid(id)) return { error: TESTIMONIAL_NOT_FOUND };
  const parsed = testimonialSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля" };
  }
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("testimonials")
    .update(testimonialRow(parsed.data), { count: "exact" })
    .eq("id", id);
  if (error) {
    if (unexpected(error)) logError("updateTestimonial failed", { scope: "updateTestimonial", code: errorCode(error) });
    return { error: "Не удалось сохранить отзыв" };
  }
  if (!count) return { error: TESTIMONIAL_NOT_FOUND };
  revalidateTestimonials();
  return { ok: true };
}

export async function deleteTestimonial(id: string): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(id)) return { error: TESTIMONIAL_NOT_FOUND };
  const supabase = await createClient();
  const { error, count } = await supabase.from("testimonials").delete({ count: "exact" }).eq("id", id);
  if (error) {
    if (unexpected(error)) logError("deleteTestimonial failed", { scope: "deleteTestimonial", code: errorCode(error) });
    return { error: "Не удалось удалить отзыв" };
  }
  if (!count) return { error: TESTIMONIAL_NOT_FOUND };
  revalidateTestimonials();
  return { ok: true };
}

/**
 * Выход. `next` из формы (экран «нет доступа») — страница, куда вернёт следующий вход; только путь
 * этого сайта (`safeNextPath`).
 */
export async function signOut(formData?: FormData): Promise<void> {
  const supabase = await createClient();
  // Сбой выхода — только в журнал: владелец всё равно уходит на страницу входа.
  const { error } = await supabase.auth.signOut();
  if (error) logError("signOut failed", { scope: "signOut", code: errorCode(error) });
  const next = formData?.get("next");
  redirect(typeof next === "string" && next ? `/login?next=${encodeURIComponent(safeNextPath(next))}` : "/login");
}
