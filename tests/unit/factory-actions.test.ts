import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath, revalidateTag: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { ensureAdmin: async () => admin, ensureOwner: async () => admin, getAdminUser: async () => admin };
});

const ID = "f1000000-0000-4000-8000-000000000001";
const OTHER = "f1000000-0000-4000-8000-000000000002";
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
  return { createClient: async () => ({ from: (t: string) => (calls.push(["from", [t]]), query()) }) };
});

import {
  addFactoryRelation,
  saveFactoryHistory,
  saveFactoryReference,
} from "@/app/(admin)/admin/factories/actions";
import { deleteTaxonomyTerm } from "@/app/(admin)/admin/actions";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const written = (method: string) => calls.find(([n]) => n === method)?.[1][0] as Record<string, unknown> | undefined;
const called = (method: string) => calls.some(([n]) => n === method);
const CTX = { data: { slug: "meissen", country_code: "DE", reference_status: "published" } };

beforeEach(() => {
  calls.length = 0;
  queue.length = 0;
  logError.mockClear();
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
});

describe("справочные поля фабрики", () => {
  it("страна не из списка — ошибка у поля, без записи", async () => {
    const res = await saveFactoryReference({}, form({ id: ID, country_code: "XX" }));
    expect(res.fieldErrors).toEqual({ country_code: "Страна: выберите из списка" });
    expect(called("update")).toBe(false);
  });

  it("сохранение: дата правки справочника, флажок «в галерее» снят, страница фабрики и бренда сбрасываются", async () => {
    queue.push(CTX, { count: 1 });
    expect(
      await saveFactoryReference({}, form({ id: ID, kind: "factory", country_code: "AT", reference_status: "published" })),
    ).toEqual({ ok: true });
    const row = written("update");
    expect(row).toMatchObject({ kind: "factory", country_code: "AT", show_in_store: false, reference_status: "published" });
    expect(typeof row?.reference_updated_at).toBe("string");
    expect(revalidatePath).toHaveBeenCalledWith("/marki/meissen");
    expect(revalidatePath).toHaveBeenCalledWith("/maker/meissen");
    // Страна сменилась — сбрасываются обе страницы стран.
    expect(revalidatePath).toHaveBeenCalledWith("/marki/strana/germaniya");
    expect(revalidatePath).toHaveBeenCalledWith("/marki/strana/avstriya");
    expect(pingIndexNow).toHaveBeenCalledWith(expect.arrayContaining(["/marki/meissen"]));
  });

  it("«Год до» раньше «Год от» — ошибка у «Год до»", async () => {
    const res = await saveFactoryReference({}, form({ id: ID, active_from: "1900", active_to: "1850" }));
    expect(res.fieldErrors).toEqual({ active_to: "«Год до» не может быть раньше «Год от»" });
  });
});

describe("история фабрики", () => {
  it("пустая история удаляет строку, а не пишет пустую", async () => {
    queue.push(CTX, {});
    expect(await saveFactoryHistory(ID, "   ")).toEqual({ ok: true });
    expect(calls).toContainEqual(["from", ["maker_reference_texts"]]);
    expect(called("delete")).toBe(true);
    expect(called("upsert")).toBe(false);
  });

  it("непустая история — upsert по фабрике", async () => {
    queue.push(CTX, {});
    expect(await saveFactoryHistory(ID, "  ## Основание\nТекст  ")).toEqual({ ok: true });
    expect(written("upsert")).toEqual({ maker_id: ID, body_ru: "## Основание\nТекст" });
  });
});

describe("связи фабрик", () => {
  it("связь с самой собой — ошибка, без записи", async () => {
    const res = await addFactoryRelation(ID, { to_maker_id: ID, relation: "successor" });
    expect(res.error).toBe("Фабрика не может быть связана сама с собой.");
    expect(called("insert")).toBe(false);
  });

  it("вид связи не из списка — ошибка", async () => {
    const res = await addFactoryRelation(ID, { to_maker_id: OTHER, relation: "owns" });
    expect(res.fieldErrors).toEqual({ relation: "Связь: выберите из списка" });
  });

  it("связь записывается с годом и примечанием", async () => {
    queue.push(CTX, {});
    expect(await addFactoryRelation(ID, { to_maker_id: OTHER, relation: "acquired", year: "1891", note_ru: "" })).toEqual({
      ok: true,
    });
    expect(written("insert")).toEqual({ from_maker_id: ID, to_maker_id: OTHER, relation: "acquired", year: 1891, note_ru: null });
  });
});

describe("удаление фабрики с марками", () => {
  it("RF001 — понятный текст с числом марок, в журнал не пишем", async () => {
    queue.push({ data: { slug: "meissen" } }, { error: { code: "RF001", message: "has marks", details: "4" } });
    expect(await deleteTaxonomyTerm("makers", ID)).toEqual({
      error: "Нельзя удалить: у фабрики 4 марки в справочнике марок. Сначала удалите их или перенесите на другую фабрику.",
    });
    expect(logError).not.toHaveBeenCalled();
  });
});
