"use server";

import { redirect } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { glossaryPaths } from "@/lib/admin/reference";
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
import { glossaryTermSchema, sourceLinkSchema } from "@/lib/validation/reference";
import { slugFromTitle, SLUG_ERROR } from "@/lib/validation/slug";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Словарь терминов (/slovar, план 4). Правка ревалидирует список, страницу термина и sitemap;
// IndexNow — только опубликованное (и снятое с публикации: адрес теперь 404).

const NOT_FOUND: ActionState = { error: "Термин не найден — обновите страницу." };
type Status = "draft" | "review" | "published";
interface TermContext {
  slug: string;
  status: Status;
}
type Ctx = { ok: true; ctx: TermContext } | { ok: false; state: ActionState };

async function termContext(supabase: ServerClient, id: string, scope: string): Promise<Ctx> {
  const { data, error } = await supabase.from("glossary_terms").select("slug, status").eq("id", id).maybeSingle();
  if (error) return { ok: false, state: readFailed(scope, error) };
  if (!data) return { ok: false, state: NOT_FOUND };
  return { ok: true, ctx: data as TermContext };
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

export async function saveGlossaryTerm(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const rawId = str(fd, "id");
  const id = rawId === "" ? null : rawId;
  if (id !== null && !isUuid(id)) return NOT_FOUND;
  const parsed = glossaryTermSchema.safeParse({
    term_ru: str(fd, "term_ru"),
    slug: str(fd, "slug"),
    term_original: str(fd, "term_original"),
    short_def_ru: str(fd, "short_def_ru"),
    body_ru: str(fd, "body_ru"),
    material_id: str(fd, "material_id"),
    technique_id: str(fd, "technique_id"),
    seo_title: str(fd, "seo_title"),
    seo_description: str(fd, "seo_description"),
    sort_order: str(fd, "sort_order") || undefined,
  });
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;

  let before: TermContext | null = null;
  if (id) {
    const r = await termContext(supabase, id, "saveGlossaryTerm");
    if (!r.ok) return r.state;
    before = r.ctx;
  }
  // Пустой адрес при правке оставляет прежний — как у марок и надписей.
  const slug = parsed.data.slug ?? before?.slug ?? slugFromTitle(parsed.data.term_ru);
  if (!slug) return { error: SLUG_ERROR, fieldErrors: { slug: SLUG_ERROR } };
  const row = { ...parsed.data, slug };

  const { data: saved, error } = id
    ? await supabase.from("glossary_terms").update(row).eq("id", id).select("id").single()
    : await supabase.from("glossary_terms").insert(row).select("id").single();
  if (error || !saved) {
    if (errorCode(error) === "PGRST116") return NOT_FOUND;
    return failed("saveGlossaryTerm", error);
  }
  applyPaths(glossaryPaths({ slug, oldSlug: before?.slug ?? null, published: before?.status === "published" }));
  if (!id) redirect(`/admin/glossary/${(saved as { id: string }).id}/edit`);
  return { ok: true };
}

export async function setGlossaryStatus(id: string, status: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  if (status !== "draft" && status !== "review" && status !== "published") return { error: "Неизвестный статус" };
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await termContext(session.supabase, id, "setGlossaryStatus");
  if (!r.ok) return r.state;
  // «Проверено и опубликовать» — отметка, кто и когда проверил, как у марок.
  const patch =
    status === "published"
      ? { status, verified_at: new Date().toISOString(), verified_by: session.user.id }
      : { status };
  const { error, count } = await session.supabase
    .from("glossary_terms")
    .update(patch, { count: "exact" })
    .eq("id", id);
  if (error) return failed("setGlossaryStatus", error);
  if (!count) return NOT_FOUND;
  applyPaths(glossaryPaths({ slug: r.ctx.slug, published: status === "published" || r.ctx.status === "published" }));
  return { ok: true };
}

export async function deleteGlossaryTerm(id: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await termContext(session.supabase, id, "deleteGlossaryTerm");
  if (!r.ok) return r.state;
  if (r.ctx.status === "published") {
    return { error: "Опубликованный термин удалить нельзя — сначала снимите его с публикации." };
  }
  const { error, count } = await session.supabase.from("glossary_terms").delete({ count: "exact" }).eq("id", id);
  if (error) return failed("deleteGlossaryTerm", error);
  if (!count) return NOT_FOUND;
  applyPaths(glossaryPaths({ slug: r.ctx.slug, published: false }));
  redirect("/admin/glossary");
}

export async function addGlossarySource(termId: string, input: unknown): Promise<ActionState> {
  if (!isUuid(termId)) return NOT_FOUND;
  const parsed = sourceLinkSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await termContext(session.supabase, termId, "addGlossarySource");
  if (!r.ok) return r.state;
  const { error } = await session.supabase.from("glossary_sources").insert({ term_id: termId, ...parsed.data });
  if (error) {
    if (errorCode(error) === "23505") return { error: "Этот источник уже добавлен." };
    return failed("addGlossarySource", error);
  }
  applyPaths(glossaryPaths({ slug: r.ctx.slug, published: r.ctx.status === "published" }));
  return { ok: true };
}

export async function removeGlossarySource(termId: string, sourceId: string): Promise<ActionState> {
  if (!isUuid(termId) || !isUuid(sourceId)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await termContext(session.supabase, termId, "removeGlossarySource");
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase
    .from("glossary_sources")
    .delete({ count: "exact" })
    .eq("term_id", termId)
    .eq("source_id", sourceId);
  if (error) return failed("removeGlossarySource", error);
  if (!count) return { error: "Связь не найдена — обновите страницу." };
  applyPaths(glossaryPaths({ slug: r.ctx.slug, published: r.ctx.status === "published" }));
  return { ok: true };
}
