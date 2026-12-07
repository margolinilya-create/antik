import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

/** Любой запрос к Supabase → db.result (цепочка методов любой длины); очередь — по одному ответу. */
const db = vi.hoisted(() => ({
  result: { data: null as unknown, error: null as unknown, count: undefined as number | undefined },
  queue: [] as { data: unknown; error: unknown; count?: number }[],
}));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(db.queue.shift() ?? db.result).then(ok)
            : () => query(),
      },
    );
  return { createClient: async () => ({ from: () => query(), rpc: () => query() }) };
});

const M1 = "60000000-0000-4000-8000-000000000001";
const X1 = "60000000-0000-4000-8000-000000000002";
const revalidated = () => revalidatePath.mock.calls.map((c) => c[0]);
const pinged = () => pingIndexNow.mock.calls.flatMap((c) => c[0] as string[]);

beforeEach(() => {
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
  logError.mockClear();
  db.queue.length = 0;
});

describe("updateTaxonomyTerm — лендинг справочника", () => {
  it("мастер: новый и старый адрес и /brands ревалидируются до пинга IndexNow", async () => {
    db.result = { data: { slug: "faberge" }, error: null, count: 1 }; // slug до правки; запись задела 1 строку
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await updateTaxonomyTerm("makers", M1, { name_ru: "Фаберже", slug: "faberge-house" });
    expect(res).toEqual({ ok: true });
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/maker/faberge-house", "/maker/faberge", "/brands", "/catalog"]),
    );
    expect(pinged()).toContain("/maker/faberge-house");
    const lastRevalidate = Math.max(...revalidatePath.mock.invocationCallOrder);
    expect(lastRevalidate).toBeLessThan(pingIndexNow.mock.invocationCallOrder[0]);
  });

  it("материал: лендинга нет — каталог", async () => {
    db.result = { data: { slug: "farfor" }, error: null, count: 1 };
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm("materials", X1, { name_ru: "Фарфор", slug: "farfor" });
    expect(revalidated()).toContain("/catalog");
    expect(pinged()).toEqual(["/catalog"]);
  });
});

describe("IndexNow после правки предмета", () => {
  it.each([
    ["draft", false],
    ["archived", false],
    ["in_stock", true],
    ["reserved", true],
    ["sold", true],
  ] as const)("статус %s → адрес предмета в пинге: %s", async (status, pingItem) => {
    db.result = {
      data: [{ slug: "vaza", status, category: { slug: "farfor" }, era: null, maker: { slug: "kuznetsov" } }],
      error: null,
      count: 1,
    };
    const { setItemStatus } = await import("@/app/(admin)/admin/actions");
    await setItemStatus("90000000-0000-4000-8000-000000000001", "vaza", status);
    // Страница предмета ревалидируется всегда (черновик должен перестать отдаваться).
    expect(revalidated()).toContain("/item/vaza");
    expect(revalidated()).toContain("/maker/kuznetsov");
    expect(pinged().includes("/item/vaza")).toBe(pingItem);
  });
});

describe("revalidateItems — предметы не прочитаны", () => {
  it("сбой чтения: лог, сброс по шаблонам с route group, IndexNow — только / и /catalog", async () => {
    db.queue.push({ data: null, error: { code: "57014", message: "timeout", details: "x" } });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), ["90000000-0000-4000-8000-000000000001"]);
    expect(logError).toHaveBeenCalledTimes(1);
    const [message, ctx] = logError.mock.calls[0];
    expect(message).toBe("revalidateItems failed");
    expect(ctx).toEqual({ scope: "revalidateItems", code: "57014" });
    expect(revalidatePath.mock.calls).toEqual(
      expect.arrayContaining([
        ["/"],
        ["/catalog"],
        ["/sitemap.xml"],
        ["/(storefront)/item/[slug]", "page"],
        ["/(storefront)/category/[slug]", "page"],
        ["/(storefront)/era/[slug]", "page"],
        ["/(storefront)/maker/[slug]", "page"],
      ]),
    );
    expect(revalidatePath).toHaveBeenCalledTimes(7);
    expect(pingIndexNow.mock.calls).toEqual([[["/", "/catalog"]]]);
  });

  it("действие всё равно отвечает успехом: данные уже изменены", async () => {
    db.queue.push(
      { data: null, error: null, count: 1 }, // update статуса
      { data: null, error: { code: "08006", message: "connection" } }, // чтение для ревалидации
    );
    const { setItemStatus } = await import("@/app/(admin)/admin/actions");
    expect(await setItemStatus("90000000-0000-4000-8000-000000000001", "vaza", "sold")).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/item/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/items");
  });

  it("успешное чтение — без лога", async () => {
    db.queue.push({ data: [], error: null });
    const { revalidateItems } = await import("@/lib/admin/revalidate");
    const { createClient } = await import("@/lib/supabase/server");
    await revalidateItems(await createClient(), ["90000000-0000-4000-8000-000000000001"]);
    expect(logError).not.toHaveBeenCalled();
  });
});
