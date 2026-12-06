import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: { siteUrl: "https://reliqua.ru" } }));

/** Ответ Supabase на любой запрос: цепочка методов любой длины, await → db.result. */
const db = vi.hoisted(() => ({
  result: { data: null as unknown, error: null as unknown },
  rpc: { data: [] as unknown, error: null as unknown },
}));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown, fail: (e: unknown) => unknown) =>
                Promise.resolve(db.result).then(ok, fail)
            : () => query(),
      },
    );
  return { createClient: async () => ({ from: () => query(), rpc: async () => db.rpc }) };
});
// Клиентские части инбокса для серверного рендера не нужны.
vi.mock("@/components/admin/InquiryStatusSelect", () => ({ InquiryStatusSelect: () => null }));
vi.mock("@/components/admin/InquiryReservation", () => ({ InquiryReservation: () => null }));
vi.mock("@/components/admin/InquiryNote", () => ({ InquiryNote: () => null }));
vi.mock("@/lib/supabase/auth", () => ({
  getAdminUser: async () => ({ id: "u1", email: null, role: "owner", full_name: null }),
}));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));

const row = (over: Record<string, unknown>) => ({
  id: "q1",
  item_id: null,
  type: "reserve",
  status: "new",
  customer_name: "Аноним",
  phone: "+70000000000",
  email: null,
  telegram: null,
  message_ru: null,
  offer_amount: null,
  admin_note: null,
  total_estimate: null,
  items_snapshot: null,
  source: "cart",
  attribution: null,
  created_at: "2026-12-06T10:00:00Z",
  item: null,
  ...over,
});

// То, что аноним может положить в jsonb одним POST /rest/v1/inquiries.
const hostile = [
  row({ id: "a1", attribution: { utm_source: { toString: 1 } } }),
  row({ id: "a2", attribution: 42 }),
  row({ id: "a3", attribution: ["yandex"] }),
  row({ id: "a4", attribution: "yandex" }),
  row({ id: "s1", items_snapshot: "oops" }),
  row({ id: "s2", items_snapshot: { length: 2 } }),
  row({ id: "s3", items_snapshot: [{ slug: "vaza", title: { x: 1 }, price: null }] }),
  row({ id: "s4", items_snapshot: [7, null, "x", [1]] }),
];

beforeEach(() => {
  logError.mockClear();
  db.result = { data: null, error: null };
  db.rpc = { data: [], error: null };
});

describe("инбокс заявок: битые jsonb от анонима", () => {
  it("страница рендерится и не падает", async () => {
    db.result = { data: hostile, error: null };
    const { default: Page } = await import("@/app/(admin)/admin/inquiries/page");
    const html = renderToString(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Аноним");
    expect(html).not.toContain("[object Object]");
  });

  it("атрибуция: не-объект и не-строковые значения → null", async () => {
    db.result = { data: hostile.filter((r) => r.id.startsWith("a")), error: null };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows.map((r) => r.attribution)).toEqual([null, null, null, null]);
  });

  it("атрибуция: строки проходят без ts, лишние ключи отбрасываются", async () => {
    db.result = {
      data: [row({ attribution: { utm_source: "yandex", landing: "/item/vaza", evil: { x: 1 } } })],
      error: null,
    };
    const { listInquiries } = await import("@/lib/queries/admin");
    expect((await listInquiries()).rows[0].attribution).toEqual({ utm_source: "yandex", landing: "/item/vaza" });
  });

  it("снимок корзины: не-массив → null, битые элементы отбрасываются", async () => {
    db.result = { data: hostile.filter((r) => r.id.startsWith("s")), error: null };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows.map((r) => r.items_snapshot)).toEqual([null, null, [], []]);
  });

  it("снимок корзины: корректные элементы сохраняются, цена не-число → null", async () => {
    db.result = {
      data: [
        row({
          items_snapshot: [
            { slug: "vaza", title: "Ваза", price: null },
            { slug: "kreslo", title: "Кресло", price: 120000 },
            { slug: "lampa", title: "Лампа", price: "100" },
          ],
        }),
      ],
      error: null,
    };
    const { listInquiries } = await import("@/lib/queries/admin");
    expect((await listInquiries()).rows[0].items_snapshot).toEqual([
      { item_id: null, slug: "vaza", title: "Ваза", price: null },
      { item_id: null, slug: "kreslo", title: "Кресло", price: 120000 },
      { item_id: null, slug: "lampa", title: "Лампа", price: null },
    ]);
  });
});

describe("предметы заявки", () => {
  it("раскладываются по заявкам из одного вызова RPC", async () => {
    db.result = { data: [row({ id: "q1" }), row({ id: "q2" })], error: null };
    db.rpc = {
      data: [{ inquiry_id: "q2", item_id: "i1", slug: "vaza", title_ru: "Ваза", status: "reserved", reserved_here: true }],
      error: null,
    };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows.map((r) => r.linked_items)).toEqual([
      [],
      [{ id: "i1", slug: "vaza", title_ru: "Ваза", status: "reserved", reserved_here: true }],
    ]);
  });

  it("ошибка RPC — заявки видны, предметов нет, запись в лог", async () => {
    db.result = { data: [row({ id: "q1" })], error: null };
    db.rpc = { data: null, error: { message: "function inquiry_linked_items does not exist", code: "42883" } };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows[0].linked_items).toEqual([]);
    expect(logError).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ scope: "inquiryLinkedItems" }));
  });
});

describe("инбокс заявок: фильтры и страницы", () => {
  it("с фильтрами и страницей пустой ответ — пустая страница, а не сбой", async () => {
    db.result = { data: [], error: null };
    const { listInquiries } = await import("@/lib/queries/admin");
    const res = await listInquiries({ status: "new", type: "waitlist", page: 2 });
    expect(res).toEqual({ rows: [], total: 0 });
  });
});

describe("запросы админки не глотают ошибки молча", () => {
  const fail = { message: "column inquiries.attribution does not exist", code: "42703" };

  it("listInquiries: пустой список и запись в лог", async () => {
    db.result = { data: null, error: fail };
    const { listInquiries } = await import("@/lib/queries/admin");
    expect(await listInquiries()).toEqual({ rows: [], total: 0 });
    expect(logError).toHaveBeenCalledWith(fail.message, expect.objectContaining({ scope: "listInquiries", code: "42703" }));
  });

  it.each([
    "listAdminItems",
    "getTaxonomyOptions",
    "getTaxonomyFull",
    "getDashboardCounts",
    "listAdminTestimonials",
  ] as const)("%s пишет ошибку в лог", async (name) => {
    db.result = { data: null, error: fail };
    const mod = await import("@/lib/queries/admin");
    await (mod[name] as () => Promise<unknown>)();
    expect(logError).toHaveBeenCalledWith(fail.message, expect.objectContaining({ scope: name }));
  });

  it("getItemForEdit: «не найдено» (PGRST116) — не ошибка, прочее — в лог", async () => {
    const { getItemForEdit } = await import("@/lib/queries/admin");
    db.result = { data: null, error: { message: "0 rows", code: "PGRST116" } };
    expect(await getItemForEdit("x")).toBeNull();
    expect(logError).not.toHaveBeenCalled();
    db.result = { data: null, error: fail };
    expect(await getItemForEdit("x")).toBeNull();
    expect(logError).toHaveBeenCalledWith(fail.message, expect.objectContaining({ scope: "getItemForEdit" }));
  });
});
