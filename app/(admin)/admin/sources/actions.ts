"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/admin/ids";
import { CLUE_TEMPLATE, FACTORY_TEMPLATE, GLOSSARY_TEMPLATE, MARK_TEMPLATE, MAKER_TEMPLATE } from "@/lib/admin/reference";
import { NO_ACCESS, adminSession, failed, invalid } from "@/lib/admin/reference-server";
import { errorCode } from "@/lib/log-code";
import { sourceSchema } from "@/lib/validation/reference";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Источники справочника марок (план 2). Источник — общий для марок, фабрик и надписей: правка
// названия видна на всех их страницах, поэтому сбрасываются шаблоны всех трёх. Используемый
// источник не удаляется — триггер БД (0031) отказывает с 23503 и числом ссылок в detail.

const NOT_FOUND: ActionState = { error: "Источник не найден — обновите страницу." };

const LINK_FORMS = { one: "ссылка", few: "ссылки", many: "ссылок", other: "ссылок" } as const;
function linkCount(n: number): string {
  const rule = new Intl.PluralRules("ru-RU").select(n) as keyof typeof LINK_FORMS;
  return `${n} ${LINK_FORMS[rule] ?? LINK_FORMS.many}`;
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

function parse(fd: FormData) {
  return sourceSchema.safeParse({
    title: str(fd, "title"),
    author: str(fd, "author"),
    year: str(fd, "year"),
    publisher: str(fd, "publisher"),
    url: str(fd, "url"),
    kind: str(fd, "kind") || undefined,
    reliability: str(fd, "reliability") || undefined,
  });
}

function revalidateSources() {
  revalidatePath("/admin/sources");
  for (const t of [MARK_TEMPLATE, FACTORY_TEMPLATE, CLUE_TEMPLATE, GLOSSARY_TEMPLATE, MAKER_TEMPLATE]) revalidatePath(t, "page");
}

export async function createSource(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = parse(fd);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { error } = await session.supabase.from("reference_sources").insert(parsed.data).select("id").single();
  if (error) return failed("createSource", error);
  revalidatePath("/admin/sources");
  return { ok: true };
}

export async function updateSource(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  if (!isUuid(id)) return NOT_FOUND;
  const parsed = parse(fd);
  if (!parsed.success) return invalid(parsed.error.issues);
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { error, count } = await session.supabase
    .from("reference_sources")
    .update(parsed.data, { count: "exact" })
    .eq("id", id);
  if (error) return failed("updateSource", error);
  if (!count) return NOT_FOUND;
  revalidateSources();
  return { ok: true };
}

export async function deleteSource(id: string): Promise<ActionState> {
  if (!isUuid(id)) return NOT_FOUND;
  const session = await adminSession();
  if (!session) return NO_ACCESS;
  const { error, count } = await session.supabase.from("reference_sources").delete({ count: "exact" }).eq("id", id);
  if (error) {
    if (errorCode(error) === "23503") {
      const n = Number.parseInt(String((error as { details?: unknown }).details ?? ""), 10);
      const uses = Number.isFinite(n) && n > 0 ? ` (${linkCount(n)})` : "";
      return { error: `Источник используется${uses} — сначала уберите его из марок, фабрик, надписей и терминов словаря.` };
    }
    return failed("deleteSource", error);
  }
  if (!count) return NOT_FOUND;
  revalidatePath("/admin/sources");
  return { ok: true };
}
