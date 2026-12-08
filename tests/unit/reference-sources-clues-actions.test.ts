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

import { createSource, deleteSource, updateSource } from "@/app/(admin)/admin/sources/actions";
import { deleteClue, saveClue, setClueStatus } from "@/app/(admin)/admin/clues/actions";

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

describe("источники", () => {
  it("ссылка не http(s) — ошибка у поля, без записи", async () => {
    const res = await createSource({}, form({ title: "Röntgen", url: "ftp://x" }));
    expect(res.fieldErrors).toEqual({ url: "Ссылка: адрес http(s)://…" });
    expect(called("insert")).toBe(false);
  });

  it("новый источник записывается, витрина справочника ревалидируется", async () => {
    queue.push({ data: { id: ID } });
    expect(await createSource({}, form({ title: "Röntgen", year: "1981", kind: "book", reliability: "authoritative" }))).toEqual({
      ok: true,
    });
    expect(written("insert")).toMatchObject({ title: "Röntgen", year: 1981, kind: "book", reliability: "authoritative" });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/sources");
  });

  it("правка источника сбрасывает и страницы терминов словаря (источник общий)", async () => {
    queue.push({ count: 1 });
    expect(await updateSource({}, form({ id: ID, title: "Röntgen", kind: "book", reliability: "authoritative" }))).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/slovar/[term]", "page");
  });

  it("используемый источник не удаляется: число ссылок в тексте, в журнал не пишем", async () => {
    queue.push({ error: { code: "23503", message: "Источник используется", details: "3" } });
    expect(await deleteSource(ID)).toEqual({
      error: "Источник используется (3 ссылки) — сначала уберите его из марок, фабрик, надписей и терминов словаря.",
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it("ни одной строки — «не найден»", async () => {
    queue.push({ count: 0 });
    expect(await deleteSource(ID)).toEqual({ error: "Источник не найден — обновите страницу." });
  });
});

describe("датирующие надписи", () => {
  it("новая надпись: адрес из фразы, переход в редактор", async () => {
    queue.push({ data: { id: ID } });
    await saveClue({}, form({ phrase: "Made in Germany" }));
    expect(written("insert")).toMatchObject({ phrase: "Made in Germany", slug: "made-in-germany" });
    expect(redirect).toHaveBeenCalledWith(`/admin/clues/${ID}/edit`);
  });

  it("занятый адрес — у поля slug", async () => {
    queue.push({ data: { slug: "bavaria", status: "draft" } }, {
      error: { code: "23505", message: 'violates unique constraint "dating_clues_slug_key"' },
    });
    const res = await saveClue({}, form({ id: ID, phrase: "Bavaria", slug: "bavaria-2" }));
    expect(res.fieldErrors).toEqual({ slug: "Такой адрес (slug) уже занят." });
  });

  it("публикация надписи: IndexNow узнаёт её адрес", async () => {
    queue.push({ data: { slug: "bavaria", status: "review" } }, { count: 1 });
    expect(await setClueStatus(ID, "published")).toEqual({ ok: true });
    expect(written("update")).toEqual({ status: "published" });
    expect(pingIndexNow).toHaveBeenCalledWith(expect.arrayContaining(["/marki/priznaki/bavaria"]));
    // Шаблон с динамическим сегментом без type: "page" Next 16 не сбрасывает.
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/marki/[maker]/[mark]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/marki/priznaki/bavaria");
  });

  it("опубликованную надпись не удаляем", async () => {
    queue.push({ data: { slug: "bavaria", status: "published" } });
    expect(await deleteClue(ID)).toEqual({
      error: "Опубликованную надпись удалить нельзя — сначала снимите её с публикации.",
    });
    expect(called("delete")).toBe(false);
  });
});
