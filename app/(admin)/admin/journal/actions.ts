"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin } from "@/lib/supabase/auth";
import { journalSchema } from "@/lib/validation/journal";
import { journalPaths, nextPublishedAt } from "@/lib/admin/journal";
import { isExpectedFailure, journalSaveErrorMessage, violatedConstraint } from "@/lib/admin/errors";
import { isUuid } from "@/lib/admin/ids";
import { pingIndexNow } from "@/lib/indexnow";
import { removeStorageFiles } from "@/lib/admin/storage";
import { slugFromTitle } from "@/lib/validation/slug";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { ActionState } from "@/app/(admin)/admin/actions";

type Before = { slug: string; published_at: string | null; cover_path?: string | null };

function applyPaths(paths: { revalidate: string[]; ping: string[] }) {
  for (const p of paths.revalidate) {
    if (p.includes("[")) revalidatePath(p, "page");
    else revalidatePath(p);
  }
  revalidatePath("/admin/journal");
  // Пинг — после ответа: ошибки IndexNow только в лог (lib/indexnow.ts).
  if (paths.ping.length > 0) after(() => pingIndexNow(paths.ping));
}

/** Создание или правка статьи. Скрытое поле id решает, что именно. */
export async function saveJournalPost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  const rawId = formData.get("id");
  const id = typeof rawId === "string" && rawId !== "" ? rawId : null;
  if (id !== null && !isUuid(id)) return { error: "Статья не найдена" };

  const parsed = journalSchema.safeParse({
    title_ru: formData.get("title_ru") ?? "",
    slug: formData.get("slug") ?? "",
    excerpt_ru: formData.get("excerpt_ru") ?? "",
    body_ru: formData.get("body_ru") ?? "",
    seo_title: formData.get("seo_title") ?? "",
    seo_description: formData.get("seo_description") ?? "",
    is_featured: formData.get("is_featured") === "on",
    publish: formData.get("publish") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Проверьте поля" };
  const d = parsed.data;

  const supabase = await createClient();
  let before: Before | null = null;
  if (id) {
    const { data, error: readError } = await supabase
      .from("journal_posts")
      .select("slug, published_at")
      .eq("id", id)
      .maybeSingle();
    // Сбой чтения — не «статьи нет»: владелец должен знать, что дело в сервере.
    if (readError) {
      logError("saveJournalPost failed", { scope: "saveJournalPost", code: errorCode(readError) });
      return { error: "Сбой сервера — статья не сохранена. Попробуйте ещё раз." };
    }
    before = (data as Before | null) ?? null;
    if (!before) return { error: "Статья не найдена" };
  }
  // Пустой адрес при правке оставляет прежний: молчаливая смена slug сломала бы ссылки на статью.
  const slug = d.slug ?? (before ? before.slug : slugFromTitle(d.title_ru));
  if (!slug) return { error: "Укажите адрес (slug) латиницей" };

  const published_at = nextPublishedAt(d.publish, before?.published_at ?? null, new Date());
  const row = {
    title_ru: d.title_ru,
    slug,
    excerpt_ru: d.excerpt_ru,
    body_ru: d.body_ru,
    seo_title: d.seo_title,
    seo_description: d.seo_description,
    is_featured: d.is_featured,
    published_at,
  };
  const { data: saved, error } = id
    ? await supabase.from("journal_posts").update(row).eq("id", id).select("id").single()
    : await supabase.from("journal_posts").insert(row).select("id").single();
  // update без строки (RLS, устаревший id) — PGRST116 от .single(): «Статья не найдена».
  if (error || !saved) {
    if (!isExpectedFailure(errorCode(error))) {
      logError("saveJournalPost failed", { scope: "saveJournalPost", code: errorCode(error) });
    }
    return { error: journalSaveErrorMessage(errorCode(error), violatedConstraint(error)) };
  }

  applyPaths(
    journalPaths({
      slug,
      oldSlug: before?.slug ?? null,
      wasPublished: Boolean(before?.published_at),
      isPublished: Boolean(published_at),
    }),
  );
  if (!id) redirect(`/admin/journal/${(saved as { id: string }).id}/edit`);
  return { ok: true };
}

/**
 * Обложка статьи: файл уже в Storage (браузер загрузил его в journal/<id>/).
 * null — убрать обложку (витрина вернётся к подобранной обложке или плашке).
 */
export async function setJournalCover(postId: string, storagePath: string | null): Promise<ActionState> {
  try {
    await ensureAdmin();
  } catch {
    return { error: "Нет доступа" };
  }
  if (!isUuid(postId)) return { error: "Статья не найдена" };
  const prefix = `journal/${postId}/`;
  // Путь — только в папке этой статьи: чужой объект bucket обложкой не станет.
  if (storagePath !== null && (!storagePath.startsWith(prefix) || storagePath.includes(".."))) {
    return { error: "Недопустимый путь файла" };
  }
  const supabase = await createClient();
  const { data, error: readError } = await supabase
    .from("journal_posts")
    .select("slug, published_at, cover_path")
    .eq("id", postId)
    .maybeSingle();
  if (readError) {
    logError("setJournalCover failed", { scope: "setJournalCover", code: errorCode(readError) });
    return { error: "Не удалось сохранить обложку" };
  }
  const before = data as Before | null;
  if (!before) return { error: "Статья не найдена" };
  const { error, count } = await supabase
    .from("journal_posts")
    .update({ cover_path: storagePath }, { count: "exact" })
    .eq("id", postId);
  if (error) {
    if (!isExpectedFailure(errorCode(error))) {
      logError("setJournalCover failed", { scope: "setJournalCover", code: errorCode(error) });
    }
    return { error: "Не удалось сохранить обложку" };
  }
  // Обложка не записана — старый файл остаётся: он ещё может быть обложкой.
  if (!count) return { error: "Статья не найдена — обновите страницу." };
  const old = before.cover_path;
  // Обложка уже сменилась: сбой удаления старого файла — только в лог.
  if (old && old !== storagePath && old.startsWith(prefix)) {
    await removeStorageFiles(supabase, [old], "setJournalCover");
  }
  applyPaths(
    journalPaths({
      slug: before.slug,
      oldSlug: null,
      wasPublished: Boolean(before.published_at),
      isPublished: Boolean(before.published_at),
    }),
  );
  return { ok: true };
}
