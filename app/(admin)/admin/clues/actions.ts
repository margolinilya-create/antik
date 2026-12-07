"use server";

import { redirect } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { cluePaths } from "@/lib/admin/reference";
import {
  NO_ACCESS,
  adminSession,
  applyPaths,
  failed,
  invalid,
  readFailed,
  type ServerClient,
} from "@/lib/admin/reference-server";
import { errorCode } from "@/lib/log-code";
import { clueSchema, sourceLinkSchema } from "@/lib/validation/reference";
import { slugFromTitle, SLUG_ERROR } from "@/lib/validation/slug";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Датирующие надписи («Made in Germany», «Bavaria»…) — план 2. Правка ревалидирует хаб надписей,
// страницу надписи и страницы марок (на них список надписей); IndexNow — только опубликованное.

const NOT_FOUND: ActionState = { error: "Надпись не найдена — обновите страницу." };
type Status = "draft" | "review" | "published";
interface ClueContext {
  slug: string;
  status: Status;
}
type Ctx = { ok: true; ctx: ClueContext } | { ok: false; state: ActionState };

async function clueContext(supabase: ServerClient, id: string, scope: string): Promise<Ctx> {
  const { data, error } = await supabase.from("dating_clues").select("slug, status").eq("id", id).maybeSingle();
  if (error) return { ok: false, state: readFailed(scope, error) };
  if (!data) return { ok: false, state: NOT_FOUND };
  return { ok: true, ctx: data as ClueContext };
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

export async function saveClue(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const rawId = str(fd, "id");
  const id = rawId === "" ? null : rawId;
  if (id !== null && !isUuid(id)) return NOT_FOUND;
  const parsed = clueSchema.safeParse({
    phrase: str(fd, "phrase"),
    slug: str(fd, "slug"),
    year_from: str(fd, "year_from"),
    year_to: str(fd, "year_to"),
    explanation_ru: str(fd, "explanation_ru"),
    confidence: str(fd, "confidence") || undefined,
    seo_title: str(fd, "seo_title"),
    seo_description: str(fd, "seo_description"),
    sort_order: str(fd, "sort_order") || undefined,
  });
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;

  let before: ClueContext | null = null;
  if (id) {
    const r = await clueContext(supabase, id, "saveClue");
    if (!r.ok) return r.state;
    before = r.ctx;
  }
  // Пустой адрес при правке оставляет прежний — как у марок.
  const slug = parsed.data.slug ?? before?.slug ?? slugFromTitle(parsed.data.phrase);
  if (!slug) return { error: SLUG_ERROR, fieldErrors: { slug: SLUG_ERROR } };
  const row = { ...parsed.data, slug };

  const { data: saved, error } = id
    ? await supabase.from("dating_clues").update(row).eq("id", id).select("id").single()
    : await supabase.from("dating_clues").insert(row).select("id").single();
  if (error || !saved) {
    if (errorCode(error) === "PGRST116") return NOT_FOUND;
    return failed("saveClue", error);
  }
  applyPaths(cluePaths({ slug, oldSlug: before?.slug ?? null, published: before?.status === "published" }));
  if (!id) redirect(`/admin/clues/${(saved as { id: string }).id}/edit`);
  return { ok: true };
}

export async function setClueStatus(id: string, status: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  if (status !== "draft" && status !== "review" && status !== "published") return { error: "Неизвестный статус" };
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await clueContext(session.supabase, id, "setClueStatus");
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase
    .from("dating_clues")
    .update({ status }, { count: "exact" })
    .eq("id", id);
  if (error) return failed("setClueStatus", error);
  if (!count) return NOT_FOUND;
  // И публикация, и снятие с неё (адрес теперь 404) — повод сообщить IndexNow.
  applyPaths(cluePaths({ slug: r.ctx.slug, published: status === "published" || r.ctx.status === "published" }));
  return { ok: true };
}

export async function deleteClue(id: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await clueContext(session.supabase, id, "deleteClue");
  if (!r.ok) return r.state;
  if (r.ctx.status === "published") {
    return { error: "Опубликованную надпись удалить нельзя — сначала снимите её с публикации." };
  }
  const { error, count } = await session.supabase.from("dating_clues").delete({ count: "exact" }).eq("id", id);
  if (error) return failed("deleteClue", error);
  if (!count) return NOT_FOUND;
  applyPaths(cluePaths({ slug: r.ctx.slug, published: false }));
  redirect("/admin/clues");
}

export async function addClueSource(clueId: string, input: unknown): Promise<ActionState> {
  if (!isUuid(clueId)) return NOT_FOUND;
  const parsed = sourceLinkSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await clueContext(session.supabase, clueId, "addClueSource");
  if (!r.ok) return r.state;
  const { error } = await session.supabase.from("clue_sources").insert({ clue_id: clueId, ...parsed.data });
  if (error) {
    if (errorCode(error) === "23505") return { error: "Этот источник уже добавлен." };
    return failed("addClueSource", error);
  }
  applyPaths(cluePaths({ slug: r.ctx.slug, published: r.ctx.status === "published" }));
  return { ok: true };
}

export async function removeClueSource(clueId: string, sourceId: string): Promise<ActionState> {
  if (!isUuid(clueId) || !isUuid(sourceId)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await clueContext(session.supabase, clueId, "removeClueSource");
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase
    .from("clue_sources")
    .delete({ count: "exact" })
    .eq("clue_id", clueId)
    .eq("source_id", sourceId);
  if (error) return failed("removeClueSource", error);
  if (!count) return { error: "Связь не найдена — обновите страницу." };
  applyPaths(cluePaths({ slug: r.ctx.slug, published: r.ctx.status === "published" }));
  return { ok: true };
}
