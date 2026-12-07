"use server";

import { isUuid } from "@/lib/admin/ids";
import { FACTORY_TEMPLATE, factoryPaths } from "@/lib/admin/reference";
import {
  NO_ACCESS,
  adminSession,
  applyPaths,
  countrySlugs,
  failed,
  invalid,
  readFailed,
  type ServerClient,
} from "@/lib/admin/reference-server";
import { errorCode } from "@/lib/log-code";
import { makerReferenceSchema, makerRelationSchema, sourceLinkSchema } from "@/lib/validation/reference";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Справочник фабрики (план 2): справочные поля мастера, история (maker_reference_texts — не в
// публичной строке makers), владельцы и преемники, источники. Имя и адрес фабрики правятся в
// «Справочниках», как раньше. Правка сбрасывает /marki/<slug>, страну (старую и новую),
// /maker/<slug> и /brands (show_in_store решает, коммерческая страница или 308 в справочник).

const NOT_FOUND: ActionState = { error: "Фабрика не найдена — обновите страницу." };
const HISTORY_MAX = 50_000;

interface FactoryContext {
  slug: string;
  country_code: string | null;
  reference_status: "draft" | "review" | "published";
}
type Ctx = { ok: true; ctx: FactoryContext } | { ok: false; state: ActionState };

async function factoryContext(supabase: ServerClient, id: string, scope: string): Promise<Ctx> {
  const { data, error } = await supabase
    .from("makers")
    .select("slug, country_code, reference_status")
    .eq("id", id)
    .maybeSingle();
  if (error) return { ok: false, state: readFailed(scope, error) };
  if (!data) return { ok: false, state: NOT_FOUND };
  return { ok: true, ctx: data as FactoryContext };
}

function revalidateFactory(ctx: FactoryContext, extra: { countryCode?: string | null; published?: boolean } = {}) {
  applyPaths(
    factoryPaths({
      slug: ctx.slug,
      countrySlugs: countrySlugs(ctx.country_code, extra.countryCode),
      published: ctx.reference_status === "published" || Boolean(extra.published),
    }),
  );
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

export async function saveFactoryReference(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  if (!isUuid(id)) return NOT_FOUND;
  const parsed = makerReferenceSchema.safeParse({
    kind: str(fd, "kind") || undefined,
    name_original: str(fd, "name_original"),
    country_code: str(fd, "country_code"),
    city: str(fd, "city"),
    active_from: str(fd, "active_from"),
    active_to: str(fd, "active_to"),
    show_in_store: fd.get("show_in_store") === "on",
    reference_status: str(fd, "reference_status") || undefined,
  });
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await factoryContext(session.supabase, id, "saveFactoryReference");
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase
    .from("makers")
    .update({ ...parsed.data, reference_updated_at: new Date().toISOString() }, { count: "exact" })
    .eq("id", id);
  if (error) return failed("saveFactoryReference", error);
  if (!count) return NOT_FOUND;
  revalidateFactory(r.ctx, {
    countryCode: parsed.data.country_code,
    published: parsed.data.reference_status === "published",
  });
  return { ok: true };
}

/** История фабрики (RichText). Пустой текст — строки нет вовсе, а не пустая строка. */
export async function saveFactoryHistory(makerId: string, body: string): Promise<ActionState> {
  if (!isUuid(makerId)) return NOT_FOUND;
  const text = typeof body === "string" ? body.replace(/\r\n?/g, "\n").trim() : "";
  if (text.length > HISTORY_MAX) {
    const message = `История: не длиннее ${HISTORY_MAX.toLocaleString("ru-RU")} символов`;
    return { error: message, fieldErrors: { body_ru: message } };
  }
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { supabase } = session;
  const r = await factoryContext(supabase, makerId, "saveFactoryHistory");
  if (!r.ok) return r.state;
  const { error } =
    text === ""
      ? await supabase.from("maker_reference_texts").delete().eq("maker_id", makerId)
      : await supabase.from("maker_reference_texts").upsert({ maker_id: makerId, body_ru: text });
  if (error) return failed("saveFactoryHistory", error);
  const { error: touchError } = await supabase
    .from("makers")
    .update({ reference_updated_at: new Date().toISOString() })
    .eq("id", makerId);
  if (touchError) return failed("saveFactoryHistory", touchError);
  revalidateFactory(r.ctx);
  return { ok: true };
}

// --- Владельцы и преемники ----------------------------------------------------------------

export async function addFactoryRelation(fromId: string, input: unknown): Promise<ActionState> {
  if (!isUuid(fromId)) return NOT_FOUND;
  const parsed = makerRelationSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  if (parsed.data.to_maker_id === fromId) {
    const message = "Фабрика не может быть связана сама с собой.";
    return { error: message, fieldErrors: { to_maker_id: message } };
  }
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await factoryContext(session.supabase, fromId, "addFactoryRelation");
  if (!r.ok) return r.state;
  const { error } = await session.supabase.from("maker_relations").insert({ from_maker_id: fromId, ...parsed.data });
  if (error) return failed("addFactoryRelation", error);
  revalidateFactory(r.ctx);
  // Связь видна и на странице второй фабрики.
  applyPaths({ revalidate: [FACTORY_TEMPLATE], ping: [] });
  return { ok: true };
}

export async function removeFactoryRelation(id: string): Promise<ActionState> {
  const gone: ActionState = { error: "Связь не найдена — обновите страницу." };
  if (!isUuid(id)) return gone;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { data, error } = await session.supabase.from("maker_relations").delete().eq("id", id).select("from_maker_id");
  if (error) return failed("removeFactoryRelation", error);
  const fromId = (data as { from_maker_id: string }[] | null)?.[0]?.from_maker_id;
  if (!fromId) return gone;
  const r = await factoryContext(session.supabase, fromId, "removeFactoryRelation");
  if (r.ok) revalidateFactory(r.ctx);
  applyPaths({ revalidate: [FACTORY_TEMPLATE], ping: [] });
  return { ok: true };
}

// --- Источники фабрики --------------------------------------------------------------------

export async function addFactorySource(makerId: string, input: unknown): Promise<ActionState> {
  if (!isUuid(makerId)) return NOT_FOUND;
  const parsed = sourceLinkSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await factoryContext(session.supabase, makerId, "addFactorySource");
  if (!r.ok) return r.state;
  const { error } = await session.supabase.from("maker_sources").insert({ maker_id: makerId, ...parsed.data });
  if (error) {
    if (errorCode(error) === "23505") return { error: "Этот источник уже добавлен." };
    return failed("addFactorySource", error);
  }
  revalidateFactory(r.ctx);
  return { ok: true };
}

export async function removeFactorySource(makerId: string, sourceId: string): Promise<ActionState> {
  if (!isUuid(makerId) || !isUuid(sourceId)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const r = await factoryContext(session.supabase, makerId, "removeFactorySource");
  if (!r.ok) return r.state;
  const { error, count } = await session.supabase
    .from("maker_sources")
    .delete({ count: "exact" })
    .eq("maker_id", makerId)
    .eq("source_id", sourceId);
  if (error) return failed("removeFactorySource", error);
  if (!count) return { error: "Связь не найдена — обновите страницу." };
  revalidateFactory(r.ctx);
  return { ok: true };
}
