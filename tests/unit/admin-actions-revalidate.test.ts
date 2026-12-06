import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

/** Любой запрос к Supabase → db.result (цепочка методов любой длины). */
const db = vi.hoisted(() => ({ result: { data: null as unknown, error: null as unknown } }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(db.result).then(ok)
            : () => query(),
      },
    );
  return { createClient: async () => ({ from: () => query(), rpc: () => query() }) };
});

const revalidated = () => revalidatePath.mock.calls.map((c) => c[0]);
const pinged = () => pingIndexNow.mock.calls.flatMap((c) => c[0] as string[]);

beforeEach(() => {
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
});

describe("updateTaxonomyTerm — лендинг справочника", () => {
  it("мастер: новый и старый адрес и /brands ревалидируются до пинга IndexNow", async () => {
    db.result = { data: { slug: "faberge" }, error: null }; // slug до правки
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await updateTaxonomyTerm("makers", "m1", { name_ru: "Фаберже", slug: "faberge-house" });
    expect(res).toEqual({ ok: true });
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/maker/faberge-house", "/maker/faberge", "/brands", "/catalog"]),
    );
    expect(pinged()).toContain("/maker/faberge-house");
    const lastRevalidate = Math.max(...revalidatePath.mock.invocationCallOrder);
    expect(lastRevalidate).toBeLessThan(pingIndexNow.mock.invocationCallOrder[0]);
  });

  it("материал: лендинга нет — каталог", async () => {
    db.result = { data: { slug: "farfor" }, error: null };
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm("materials", "x1", { name_ru: "Фарфор", slug: "farfor" });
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
    };
    const { setItemStatus } = await import("@/app/(admin)/admin/actions");
    await setItemStatus("90000000-0000-4000-8000-000000000001", "vaza", status);
    // Страница предмета ревалидируется всегда (черновик должен перестать отдаваться).
    expect(revalidated()).toContain("/item/vaza");
    expect(revalidated()).toContain("/maker/kuznetsov");
    expect(pinged().includes("/item/vaza")).toBe(pingItem);
  });
});
