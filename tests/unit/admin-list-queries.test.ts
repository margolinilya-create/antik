import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: {} }));

const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const db = vi.hoisted(() => ({ result: { data: [] as unknown, error: null as unknown, count: 0 as number | null } }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown, fail: (e: unknown) => unknown) => Promise.resolve(db.result).then(ok, fail)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return { createClient: async () => ({ from: (t: string) => (calls.push(["from", [t]]), query()) }) };
});

import { ADMIN_ITEMS_PAGE_SIZE, INQUIRIES_PAGE_SIZE, getItemForEdit, listAdminItems, listInquiries } from "@/lib/queries/admin";

const call = (name: string) => calls.find(([n]) => n === name)?.[1];

beforeEach(() => {
  calls.length = 0;
  db.result = { data: [], error: null, count: 0 };
});

describe("listAdminItems — страницы", () => {
  it("третья страница: range(100, 149), count exact", async () => {
    db.result = { data: [], error: null, count: 120 };
    const res = await listAdminItems({ page: 3 });
    expect(ADMIN_ITEMS_PAGE_SIZE).toBe(50);
    expect(call("range")).toEqual([100, 149]);
    expect(call("select")?.[1]).toEqual({ count: "exact" });
    expect(res.total).toBe(120);
  });

  it("неизвестный статус не попадает в запрос, поиск экранируется", async () => {
    await listAdminItems({ status: "hacked", q: "50%" });
    expect(calls.some(([n, a]) => n === "eq" && a[0] === "status")).toBe(false);
    expect(call("ilike")).toEqual(["title_ru", "%50\\%%"]);
  });

  it("обложка — фото с is_primary, затем по sort_order", async () => {
    db.result = {
      count: 1,
      error: null,
      data: [{
        id: "i1", slug: "vaza", title_ru: "Ваза", status: "in_stock", price: null, currency: "RUB",
        updated_at: "2026-12-06T10:00:00Z",
        images: [
          { storage_path: "b.webp", is_primary: false, sort_order: 0 },
          { storage_path: "a.webp", is_primary: true, sort_order: 1 },
        ],
      }],
    };
    const res = await listAdminItems();
    expect(res.rows[0].image).toBe("a.webp");
  });
});

describe("listInquiries — фильтры и страницы", () => {
  it("status, type и range(30, 59)", async () => {
    await listInquiries({ status: "new", type: "waitlist", page: 2 });
    expect(INQUIRIES_PAGE_SIZE).toBe(30);
    expect(calls).toEqual(
      expect.arrayContaining([
        ["eq", ["status", "new"]],
        ["eq", ["type", "waitlist"]],
        ["range", [30, 59]],
      ]),
    );
  });
});

describe("getItemForEdit — фото в порядке витрины", () => {
  it("обложка первой, затем sort_order", async () => {
    db.result = {
      count: null,
      error: null,
      data: {
        id: "i1", material_ids: [], technique_ids: [],
        images: [
          { id: "a", storage_path: "a.webp", alt_ru: null, sort_order: 0, is_primary: false },
          { id: "b", storage_path: "b.webp", alt_ru: null, sort_order: 1, is_primary: true },
        ],
      },
    };
    const item = await getItemForEdit("71000000-0000-4000-8000-000000000001");
    expect(item?.images.map((i) => i.id)).toEqual(["b", "a"]);
  });
});

describe("Выборки обзора и каталога", () => {
  it("фильтр без фото проверяет отсутствие связи, сохраняя сортировку и мастерскую", async () => {
    const maker = "a1000000-0000-4000-8000-000000000001";
    await listAdminItems({ task: "photo", sort: "oldest", maker });
    expect(call("select")?.[0]).toContain("photo_check:item_images()");
    expect(call("is")).toEqual(["photo_check", null]);
    expect(call("order")).toEqual(["created_at", { ascending: true }]);
    expect(call("eq")).toEqual(["maker_id", maker]);
    expect(call("in")).toEqual(["status", ["draft", "in_stock", "reserved"]]);
  });

  it("в выборке без размеров отсутствуют все пять размеров", async () => {
    await listAdminItems({ task: "size", sort: "title" });
    expect(calls.filter(([n]) => n === "is").map(([, args]) => args[0]).sort())
      .toEqual(["depth_mm", "diameter_mm", "height_mm", "length_mm", "width_mm"]);
    expect(call("order")).toEqual(["title_ru", { ascending: true }]);
  });
});
