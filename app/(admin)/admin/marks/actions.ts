"use server";

import { redirect } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { markPaths } from "@/lib/admin/reference";
import {
  NO_ACCESS,
  adminSession,
  applyPaths,
  countrySlugs,
  failed,
  invalid,
  one,
  readFailed,
  type ServerClient,
} from "@/lib/admin/reference-server";
import { removeStorageFiles } from "@/lib/admin/storage";
import { IMAGE_BUCKET } from "@/lib/images/storage-url";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import { commonsFileTitle, downloadCommonsImage, fetchCommonsFile } from "@/lib/reference/commons";
import { DIAGRAM_ALT_MAX, MAX_DIAGRAM_BYTES, diagramCaption, isDiagramSource } from "@/lib/reference/diagram";
import { readDiagramPng } from "@/lib/reference/diagram-png";
import { markGuide } from "@/lib/reference/guide";
import { markImageMetaSchema, markSchema, sourceLinkSchema } from "@/lib/validation/reference";
import { slugFromTitle, SLUG_ERROR } from "@/lib/validation/slug";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Действия справочника марок (план 2, CLAUDE.md §10). Связи — маленькие действия «добавить /
// убрать»; правка марки ревалидирует хаб, фабрику, страну, страницу марки и страницы надписей.

const NOT_FOUND: ActionState = { error: "Марка не найдена — обновите страницу." };
type Status = "draft" | "review" | "published";

interface MakerRef {
  slug: string;
  country_code: string | null;
}
interface MarkContext {
  slug: string;
  status: Status;
  maker: MakerRef | null;
}

const CONTEXT = "slug, status, maker:makers(slug, country_code)";

type Ctx = { ok: true; ctx: MarkContext } | { ok: false; state: ActionState };

/** Марка с фабрикой — для путей ревалидации; заодно проверка, что марка есть. */
async function markContext(supabase: ServerClient, id: string, scope: string): Promise<Ctx> {
  const { data, error } = await supabase.from("marks").select(CONTEXT).eq("id", id).maybeSingle();
  if (error) return { ok: false, state: readFailed(scope, error) };
  if (!data) return { ok: false, state: NOT_FOUND };
  const row = data as unknown as { slug: string; status: Status; maker: MakerRef | MakerRef[] | null };
  return { ok: true, ctx: { slug: row.slug, status: row.status, maker: one(row.maker) } };
}

function revalidateMark(ctx: MarkContext, published = ctx.status === "published") {
  if (!ctx.maker) return;
  applyPaths(
    markPaths({ makerSlug: ctx.maker.slug, slug: ctx.slug, countrySlugs: countrySlugs(ctx.maker.country_code), published }),
  );
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

/** Создание или правка марки. Скрытое поле id решает, что именно; статус меняют отдельные кнопки. */
export async function saveMark(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const rawId = str(fd, "id");
  const id = rawId === "" ? null : rawId;
  if (id !== null && !isUuid(id)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;

  const parsed = markSchema.safeParse({
    maker_id: str(fd, "maker_id"),
    name_ru: str(fd, "name_ru"),
    slug: str(fd, "slug"),
    inscription_text: str(fd, "inscription_text"),
    inscription_translation_ru: str(fd, "inscription_translation_ru"),
    inscription_translit: str(fd, "inscription_translit"),
    mark_type: str(fd, "mark_type"),
    colors: fd.getAll("colors").map(String),
    motifs: fd.getAll("motifs").map(String),
    year_from: str(fd, "year_from"),
    year_to: str(fd, "year_to"),
    period_text: str(fd, "period_text"),
    is_approximate: fd.get("is_approximate") === "on",
    confidence: str(fd, "confidence") || undefined,
    placement_ru: str(fd, "placement_ru"),
    description_ru: str(fd, "description_ru"),
    dating_ru: str(fd, "dating_ru"),
    confusions_ru: str(fd, "confusions_ru"),
    fakes_ru: str(fd, "fakes_ru"),
    notes_ru: str(fd, "notes_ru"),
    seo_title: str(fd, "seo_title"),
    seo_description: str(fd, "seo_description"),
    sort_order: str(fd, "sort_order") || undefined,
  });
  if (!parsed.success) return invalid(parsed.error.issues);
  const d = parsed.data;

  let before: MarkContext | null = null;
  if (id) {
    const r = await markContext(supabase, id, "saveMark");
    if (!r.ok) return r.state;
    before = r.ctx;
  }
  const { data: makerRow, error: makerError } = await supabase
    .from("makers")
    .select("slug, country_code")
    .eq("id", d.maker_id)
    .maybeSingle();
  if (makerError) return readFailed("saveMark", makerError);
  if (!makerRow) return { error: "Фабрика не найдена", fieldErrors: { maker_id: "Фабрика не найдена" } };
  const maker = makerRow as MakerRef;

  // Пустой адрес при правке оставляет прежний: молчаливая смена slug сломала бы ссылки на марку.
  const slug = d.slug ?? before?.slug ?? slugFromTitle(d.name_ru);
  if (!slug) return { error: SLUG_ERROR, fieldErrors: { slug: SLUG_ERROR } };
  const row = { ...d, slug };

  const { data: saved, error } = id
    ? await supabase.from("marks").update(row).eq("id", id).select("id").single()
    : await supabase.from("marks").insert(row).select("id").single();
  if (error || !saved) {
    // update без строки (RLS, устаревший id) — PGRST116 от .single().
    if ((error as { code?: string } | null)?.code === "PGRST116") return NOT_FOUND;
    return failed("saveMark", error);
  }

  applyPaths(
    markPaths({
      makerSlug: maker.slug,
      slug,
      oldMakerSlug: before?.maker?.slug ?? null,
      oldSlug: before?.slug ?? null,
      countrySlugs: countrySlugs(maker.country_code, before?.maker?.country_code),
      published: before?.status === "published",
    }),
  );
  if (!id) redirect(`/admin/marks/${(saved as { id: string }).id}/edit`);
  return { ok: true };
}

/** «Проверено и опубликовать»: статус, дата проверки и кто проверил. */
export async function publishMark(id: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { data, error } = await session.supabase
    .from("marks")
    .update({ status: "published", verified_at: new Date().toISOString(), verified_by: session.user.id })
    .eq("id", id)
    .select(CONTEXT);
  if (error) return failed("publishMark", error);
  const row = (data as unknown as { slug: string; maker: MakerRef | MakerRef[] | null }[] | null)?.[0];
  if (!row) return NOT_FOUND;
  revalidateMark({ slug: row.slug, status: "published", maker: one(row.maker) });
  return { ok: true };
}

/** «На проверку» / «В черновик» (и публикация без отметки о проверке не нужна — её нет). */
export async function setMarkStatus(id: string, status: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  if (status !== "draft" && status !== "review") return { error: "Неизвестный статус" };
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await markContext(session.supabase, id, "setMarkStatus");
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase.from("marks").update({ status }, { count: "exact" }).eq("id", id);
  if (error) return failed("setMarkStatus", error);
  if (!count) return NOT_FOUND;
  // Снятая с публикации марка теперь 404 — IndexNow должен узнать и об этом.
  revalidateMark(r.ctx, r.ctx.status === "published");
  return { ok: true };
}

/** Удаление марки — только неопубликованной (как статьи журнала: опубликованное сначала снимают). */
export async function deleteMark(id: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;
  const { data, error: readError } = await supabase
    .from("marks")
    .select(`${CONTEXT}, images:mark_images(storage_path)`)
    .eq("id", id)
    .maybeSingle();
  if (readError) return readFailed("deleteMark", readError);
  if (!data) return NOT_FOUND;
  const row = data as unknown as MarkContext & { maker: MakerRef | MakerRef[] | null; images: { storage_path: string }[] | null };
  if (row.status === "published") {
    return { error: "Опубликованную марку удалить нельзя — сначала снимите её с публикации." };
  }
  const { error, count } = await supabase.from("marks").delete({ count: "exact" }).eq("id", id);
  if (error) return failed("deleteMark", error);
  if (!count) return NOT_FOUND;
  revalidateMark({ slug: row.slug, status: row.status, maker: one(row.maker) });
  const paths = (row.images ?? []).map((i) => i.storage_path);
  if (!(await removeStorageFiles(supabase, paths, "deleteMark"))) {
    return { error: "Марка удалена, но файлы фото не удалось убрать из хранилища — сбой записан в журнал." };
  }
  redirect("/admin/marks");
}

// --- Источники и надписи марки ------------------------------------------------------------

export async function addMarkSource(markId: string, input: unknown): Promise<ActionState> {
  if (!isUuid(markId)) return NOT_FOUND;
  const parsed = sourceLinkSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await markContext(session.supabase, markId, "addMarkSource");
  if (!r.ok) return r.state;
  const { error } = await session.supabase.from("mark_sources").insert({ mark_id: markId, ...parsed.data });
  if (error) {
    if ((error as { code?: string }).code === "23505") return { error: "Этот источник уже добавлен." };
    return failed("addMarkSource", error);
  }
  revalidateMark(r.ctx);
  return { ok: true };
}

export async function removeMarkSource(markId: string, sourceId: string): Promise<ActionState> {
  return unlink("removeMarkSource", "mark_sources", markId, "source_id", sourceId);
}

export async function addMarkClue(markId: string, clueId: string): Promise<ActionState> {
  if (!isUuid(markId)) return NOT_FOUND;
  if (!isUuid(clueId)) return { error: "Выберите надпись" };
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await markContext(session.supabase, markId, "addMarkClue");
  if (!r.ok) return r.state;
  const { error } = await session.supabase.from("mark_dating_clues").insert({ mark_id: markId, clue_id: clueId });
  if (error) {
    if ((error as { code?: string }).code === "23505") return { error: "Эта надпись уже добавлена." };
    return failed("addMarkClue", error);
  }
  revalidateMark(r.ctx);
  return { ok: true };
}

export async function removeMarkClue(markId: string, clueId: string): Promise<ActionState> {
  return unlink("removeMarkClue", "mark_dating_clues", markId, "clue_id", clueId);
}

async function unlink(
  scope: string,
  table: "mark_sources" | "mark_dating_clues",
  markId: string,
  column: "source_id" | "clue_id",
  otherId: string,
): Promise<ActionState> {
  if (!isUuid(markId) || !isUuid(otherId)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await markContext(session.supabase, markId, scope);
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase
    .from(table)
    .delete({ count: "exact" })
    .eq("mark_id", markId)
    .eq(column, otherId);
  if (error) return failed(scope, error);
  if (!count) return { error: "Связь не найдена — обновите страницу." };
  revalidateMark(r.ctx);
  return { ok: true };
}

// --- Приватные заметки (только админка, на витрину не попадают) ---------------------------

export async function addMarkNote(markId: string, note: string): Promise<ActionState> {
  if (!isUuid(markId)) return NOT_FOUND;
  const text = typeof note === "string" ? note.trim() : "";
  if (text === "") return { error: "Заметка пустая", fieldErrors: { note: "Заметка пустая" } };
  if (text.length > 5000) return { error: "Заметка: не длиннее 5000 символов", fieldErrors: { note: "Заметка: не длиннее 5000 символов" } };
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { error } = await session.supabase
    .from("mark_private_notes")
    .insert({ mark_id: markId, note: text, created_by: session.user.id });
  if (error) return failed("addMarkNote", error);
  return { ok: true };
}

export async function deleteMarkNote(id: string): Promise<ActionState> {
  if (!isUuid(id)) return { error: "Заметка не найдена — обновите страницу." };
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { error, count } = await session.supabase.from("mark_private_notes").delete({ count: "exact" }).eq("id", id);
  if (error) return failed("deleteMarkNote", error);
  if (!count) return { error: "Заметка не найдена — обновите страницу." };
  return { ok: true };
}

// --- Фото марки ---------------------------------------------------------------------------

const PHOTO_NOT_FOUND: ActionState = { error: "Фото не найдено — обновите страницу." };
const dim = (n: unknown) => (Number.isInteger(n) && (n as number) > 0 && (n as number) <= 100_000 ? (n as number) : null);

/** Фото уже в Storage (браузер загрузил его в marks/<id>/): строка с атрибуцией, в конец списка. */
export async function addMarkImage(
  markId: string,
  storagePath: string,
  meta: unknown,
  size?: { width?: number; height?: number },
): Promise<ActionState> {
  if (!isUuid(markId)) return NOT_FOUND;
  if (typeof storagePath !== "string" || !storagePath.startsWith(`marks/${markId}/`) || storagePath.includes("..")) {
    return { error: "Недопустимый путь файла" };
  }
  if (markGuide(storagePath)) return { error: "Для схемы используйте форму «Редакционная схема»." };
  const parsed = markImageMetaSchema.safeParse(meta);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;
  const r = await markContext(supabase, markId, "addMarkImage");
  if (!r.ok) return r.state;
  return insertMarkImage(supabase, markId, r.ctx, storagePath, parsed.data, size, "addMarkImage");
}

/** Строка фото в конец списка марки и ревалидация её страниц. */
async function insertMarkImage(
  supabase: ServerClient,
  markId: string,
  ctx: MarkContext,
  storagePath: string,
  meta: Record<string, unknown>,
  size: { width?: number; height?: number } | undefined,
  scope: string,
): Promise<ActionState> {
  const { error: countError, count } = await supabase
    .from("mark_images")
    .select("id", { count: "exact", head: true })
    .eq("mark_id", markId);
  if (countError) return readFailed(scope, countError);
  const { error } = await supabase
    .from("mark_images")
    .insert({
      mark_id: markId,
      storage_path: storagePath,
      ...meta,
      width: dim(size?.width),
      height: dim(size?.height),
      // В search_marks превью берётся по sort_order. Оставляем первенство снимкам, в том числе будущим.
      sort_order: (markGuide(storagePath) ? 1_000_000 : 0) + (count ?? 0),
    })
    .select("id")
    .single();
  if (error) return failed(scope, error);
  revalidateMark(ctx);
  return { ok: true };
}

/** В отличие от фото, схему сохраняем без сжатия и переименования в браузере. */
export async function addMarkDiagram(markId: string, fd: FormData): Promise<ActionState> {
  const scope = "addMarkDiagram";
  if (!isUuid(markId)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  if (!(fd instanceof FormData)) return { error: "Проверьте поля формы." };
  const field = (name: string, message: string) => invalid([{ path: [name], message }]);
  const kind = str(fd, "kind");
  if (kind !== "diagram" && kind !== "reading") return field("kind", "Выберите вид схемы.");
  if (str(fd, "confirmed") !== "on") return field("confirmed", "Подтвердите подпись на изображении.");
  const alt = diagramCaption(kind, str(fd, "alt_ru"));
  if (!alt) return field("alt_ru", `Опишите признаки клейма без подписи вида, до ${DIAGRAM_ALT_MAX} символов.`);
  const sourceId = str(fd, "source_id");
  const missingSource = field("source_id", "Выберите привязанный к этому клейму источник с адресом HTTPS.");
  if (!isUuid(sourceId)) return missingSource;
  const file = fd.get("file");
  if (!(file instanceof File) || fd.getAll("file").length !== 1 || file.size > MAX_DIAGRAM_BYTES) {
    return field("file", `Выберите один PNG до ${MAX_DIAGRAM_BYTES / 1024} КБ.`);
  }

  const { supabase } = session;
  const r = await markContext(supabase, markId, scope);
  if (!r.ok) return r.state;
  const link = await supabase
    .from("mark_sources")
    .select("source:reference_sources(url)")
    .eq("mark_id", markId)
    .eq("source_id", sourceId)
    .maybeSingle();
  if (link.error) return readFailed(scope, link.error);
  const url = one<{ url: string | null }>(link.data?.source)?.url ?? null;
  if (!isDiagramSource(url)) return missingSource;
  const meta = markImageMetaSchema.safeParse({
    source: "own_upload", alt_ru: alt, author: "RELIQUA", source_page_url: url,
  });
  if (!meta.success) return invalid(meta.error.issues);

  const png = await readDiagramPng(file);
  if (!png) return field("file", "Нужен PNG без метаданных и чересстрочности, 8 бит RGB или RGBA, стороны 256–4096 пикселей.");
  const pathFor = (type: string) => `marks/${markId.toLowerCase()}/reliqua-${type}-${png.hash}.png`;
  const path = pathFor(kind);
  const existing = await supabase
    .from("mark_images")
    .select("id")
    .eq("mark_id", markId)
    .in("storage_path", [pathFor("diagram"), pathFor("reading")])
    .limit(1)
    .maybeSingle();
  if (existing.error) return readFailed(scope, existing.error);
  if (existing.data) return field("file", "Этот файл уже добавлен к клейму.");
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, png.bytes, { contentType: "image/png", cacheControl: "31536000", upsert: false });
  if (error) {
    logError("addMarkDiagram upload failed", { scope, code: errorCode(error) });
    return field("file", "Хранилище не приняло файл. Проверьте, не загружен ли он ранее.");
  }

  const result = await insertMarkImage(supabase, markId, r.ctx, path, meta.data, png, scope);
  if (result.ok) return result;
  // При потере ответа запись могла сохраниться. Удаляем лишь свой новый файл без привязки.
  const check = await supabase.from("mark_images").select("id").eq("storage_path", path).limit(1).maybeSingle();
  if (check.error) {
    logError("addMarkDiagram check failed", { scope, code: errorCode(check.error) });
    return { error: "Не удалось проверить сохранение схемы. Обновите страницу перед повторной загрузкой." };
  }
  if (check.data) {
    revalidateMark(r.ctx);
    return { ok: true };
  }
  if (!(await removeStorageFiles(supabase, [path], scope))) {
    return { error: "Схема не добавлена. Удалить файл из хранилища не удалось, сбой записан в журнал." };
  }
  return result;
}

/**
 * Фото марки с Wikimedia Commons по ссылке: сервер сам берёт автора, лицензию и размеры со страницы
 * файла, скачивает снимок (превью ≤ 1920 px, без обрезки) и кладёт его в marks/<id>/ от имени админа.
 */
export async function importCommonsImage(markId: string, input: { url?: unknown; alt_ru?: unknown }): Promise<ActionState> {
  if (!isUuid(markId)) return NOT_FOUND;
  const title = typeof input?.url === "string" ? commonsFileTitle(input.url) : null;
  if (!title) {
    const msg = "Ссылка: страница файла на commons.wikimedia.org";
    return { error: msg, fieldErrors: { commons_url: msg } };
  }
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;
  const r = await markContext(supabase, markId, "importCommonsImage");
  if (!r.ok) return r.state;

  const info = await fetchCommonsFile(title);
  if (!info.ok) return { error: info.error };
  const parsed = markImageMetaSchema.safeParse({
    source: "commons",
    alt_ru: typeof input.alt_ru === "string" ? input.alt_ru : "",
    author: info.file.author,
    license: info.file.license,
    license_url: info.file.licenseUrl ?? "",
    source_page_url: info.file.pageUrl,
  });
  if (!parsed.success) return invalid(parsed.error.issues);
  const image = await downloadCommonsImage(info.file.downloadUrl);
  if (!image.ok) return { error: image.error };

  const path = `marks/${markId}/commons-${crypto.randomUUID()}.${image.ext}`;
  const { error: uploadError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, image.bytes, { contentType: image.contentType, cacheControl: "31536000", upsert: false });
  if (uploadError) {
    logError("importCommonsImage upload failed", { scope: "importCommonsImage", code: errorCode(uploadError) });
    return { error: "Не удалось сохранить файл в хранилище — попробуйте ещё раз" };
  }
  const res = await insertMarkImage(
    supabase,
    markId,
    r.ctx,
    path,
    parsed.data,
    { width: info.file.width, height: info.file.height },
    "importCommonsImage",
  );
  // Строка не записалась — файл не оставляем сиротой (как registerUpload у своих фото).
  if (!res.ok) await removeStorageFiles(supabase, [path], "importCommonsImage");
  return res;
}

export async function updateMarkImage(id: string, meta: unknown): Promise<ActionState> {
  if (!isUuid(id)) return PHOTO_NOT_FOUND;
  const parsed = markImageMetaSchema.safeParse(meta);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;
  const image = await supabase.from("mark_images").select("storage_path").eq("id", id).maybeSingle();
  if (image.error) return readFailed("updateMarkImage", image.error);
  if (!image.data) return PHOTO_NOT_FOUND;
  const path = image.data.storage_path as string;
  let changes: Partial<typeof parsed.data> = parsed.data;
  if (markGuide(path)) {
    // У схем редактируем только описание. Источник, автор и вид привязаны к оригиналу.
    const kind = path.includes("/reliqua-reading-") ? "reading" : "diagram";
    const alt = diagramCaption(kind, parsed.data.alt_ru ?? "");
    if (!alt) return invalid([{ path: ["alt_ru"], message: "Опишите признаки клейма, сохранив вид схемы." }]);
    changes = { alt_ru: alt };
  }
  const { data, error } = await supabase
    .from("mark_images")
    .update(changes)
    .eq("id", id)
    .eq("storage_path", path)
    .select("mark_id");
  if (error) return failed("updateMarkImage", error);
  const markId = (data as { mark_id: string }[] | null)?.[0]?.mark_id;
  if (!markId) return PHOTO_NOT_FOUND;
  const r = await markContext(session.supabase, markId, "updateMarkImage");
  if (r.ok) revalidateMark(r.ctx);
  return { ok: true };
}

/** Строка — сразу, файл — следом; сбой удаления файла называем (как у фото предмета, §10). */
export async function deleteMarkImage(id: string): Promise<ActionState> {
  if (!isUuid(id)) return PHOTO_NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;
  const { data, error } = await supabase.from("mark_images").delete().eq("id", id).select("mark_id, storage_path");
  if (error) return failed("deleteMarkImage", error);
  const row = (data as { mark_id: string; storage_path: string }[] | null)?.[0];
  if (!row) return PHOTO_NOT_FOUND;
  const r = await markContext(supabase, row.mark_id, "deleteMarkImage");
  if (r.ok) revalidateMark(r.ctx);
  if (!(await removeStorageFiles(supabase, [row.storage_path], "deleteMarkImage"))) {
    return { error: "Фото снято с марки, но файл не удалось убрать из хранилища — сбой записан в журнал." };
  }
  return { ok: true };
}
