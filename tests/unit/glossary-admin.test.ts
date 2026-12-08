import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { ensureAdmin: async () => admin, ensureOwner: async () => admin, getAdminUser: async () => admin };
});

const ID = "d1000000-0000-4000-8000-000000000001";
const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const queue = vi.hoisted(() => [] as { data?: unknown; error?: unknown; count?: number | null }[]);
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) =>
                Promise.resolve({ data: null, error: null, count: null, ...(queue.shift() ?? {}) }).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return { createClient: async () => ({ from: () => query() }) };
});

import { deleteGlossaryTerm, saveGlossaryTerm, setGlossaryStatus } from "@/app/(admin)/admin/glossary/actions";
import { glossaryPaths } from "@/lib/admin/reference";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const written = (method: "insert" | "update") =>
  calls.find(([n]) => n === method)?.[1][0] as Record<string, unknown> | undefined;
const called = (method: string) => calls.some(([n]) => n === method);

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  logError.mockClear();
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
  redirect.mockClear();
});

describe("glossaryPaths", () => {
  it("список, страница, sitemap и админка; при смене адреса — и старый", () => {
    const p = glossaryPaths({ slug: "biskvit", oldSlug: "bisk", published: true });
    expect(p.revalidate).toEqual(
      expect.arrayContaining(["/slovar", "/slovar/biskvit", "/slovar/bisk", "/sitemap.xml", "/admin/glossary"]),
    );
    expect(p.ping).toEqual(expect.arrayContaining(["/slovar/biskvit", "/slovar", "/slovar/bisk"]));
  });
  it("неопубликованный термин IndexNow не сообщаем", () => {
    expect(glossaryPaths({ slug: "biskvit", published: false }).ping).toEqual([]);
  });
});

describe("термины словаря", () => {
  it("новый термин: адрес из названия, переход в редактор", async () => {
    queue.push({ data: { id: ID } });
    await saveGlossaryTerm({}, form({ term_ru: "Костяной фарфор", short_def_ru: "Фарфор с костяной золой." }));
    expect(written("insert")).toMatchObject({ term_ru: "Костяной фарфор", slug: "kostyanoi-farfor", material_id: null });
    expect(redirect).toHaveBeenCalledWith(`/admin/glossary/${ID}/edit`);
  });

  it("пустой термин и материал не uuid — ошибки у полей, без записи", async () => {
    const res = await saveGlossaryTerm({}, form({ term_ru: " ", material_id: "farfor" }));
    expect(Object.keys(res.fieldErrors ?? {})).toEqual(expect.arrayContaining(["term_ru", "material_id"]));
    expect(called("insert")).toBe(false);
  });

  it("краткое определение длиннее 300 символов — ошибка у поля", async () => {
    const res = await saveGlossaryTerm({}, form({ term_ru: "Люстр", short_def_ru: "о".repeat(301) }));
    expect(res.fieldErrors?.short_def_ru).toMatch(/300/);
  });

  it("занятый адрес — у поля slug", async () => {
    queue.push({ data: { slug: "lyustr", status: "draft" } }, {
      error: { code: "23505", message: 'violates unique constraint "glossary_terms_slug_key"' },
    });
    const res = await saveGlossaryTerm({}, form({ id: ID, term_ru: "Люстр", slug: "lyustr-2" }));
    expect(res.fieldErrors).toEqual({ slug: "Такой адрес (slug) уже занят." });
  });

  it("публикация: отметка проверки, IndexNow и шаблон страницы термина", async () => {
    queue.push({ data: { slug: "lyustr", status: "review" } }, { count: 1 });
    expect(await setGlossaryStatus(ID, "published")).toEqual({ ok: true });
    expect(written("update")).toMatchObject({ status: "published", verified_by: "u1" });
    expect(typeof written("update")?.verified_at).toBe("string");
    expect(pingIndexNow).toHaveBeenCalledWith(expect.arrayContaining(["/slovar/lyustr"]));
    expect(revalidatePath).toHaveBeenCalledWith("/slovar/lyustr");
  });

  it("опубликованный термин не удаляем", async () => {
    queue.push({ data: { slug: "lyustr", status: "published" } });
    expect(await deleteGlossaryTerm(ID)).toEqual({
      error: "Опубликованный термин удалить нельзя — сначала снимите его с публикации.",
    });
    expect(called("delete")).toBe(false);
  });

  it("термина нет — «не найден», без записи", async () => {
    queue.push({ data: null });
    expect(await setGlossaryStatus(ID, "published")).toEqual({ error: "Термин не найден — обновите страницу." });
    expect(called("update")).toBe(false);
  });
});
