import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { QueryError } from "@/lib/queries/result";

const logError = vi.hoisted(() => vi.fn());
const metricaToken = vi.hoisted(() => vi.fn());
const adminPageGuard = vi.hoisted(() => vi.fn());
vi.mock("@/lib/admin/metrica-store", () => ({ metricaToken, canConnectMetrica: () => true }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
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
const reservationProps = vi.hoisted(() => [] as Record<string, unknown>[]);
vi.mock("@/components/admin/InquiryReservation", () => ({
  InquiryReservation: (p: Record<string, unknown>) => (reservationProps.push(p), null),
}));
vi.mock("@/components/admin/InquiryNote", () => ({ InquiryNote: () => null }));
vi.mock("@/lib/supabase/auth", () => ({
  getAdminUser: async () => ({ id: "u1", email: null, role: "owner", full_name: null }),
  adminPageGuard,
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
  adminPageGuard.mockReset().mockResolvedValue({ id: "u1", email: null, role: "owner", full_name: null });
  metricaToken.mockReset().mockResolvedValue(undefined);
  reservationProps.length = 0;
  db.result = { data: null, error: null };
  db.rpc = { data: [], error: null };
});

describe("инбокс заявок: доступ к Метрике", () => {
  const render = async () => {
    const { default: Page } = await import("@/app/(admin)/admin/inquiries/page");
    return renderToString(await Page({ searchParams: Promise.resolve({}) }));
  };

  it("не читает токен для менеджера, без заявки и при выборе другой формы", async () => {
    adminPageGuard.mockResolvedValueOnce({ id: "u2", role: "manager" });
    for (const data of [[row({})], [], [row({ type: "offer" })], [row({ source: "other" }), row({ id: "q2" })]]) {
      db.result = { data, error: null };
      expect(await render()).not.toContain("Подключить Метрику");
    }
    expect(metricaToken).not.toHaveBeenCalled();
  });

  it("для владельца проверяет токен выбранной корзинной заявки и передаёт только режим", async () => {
    db.result = { data: [row({})], error: null };
    const csv = await render();
    expect(csv).toContain("Передача через CSV вручную");
    expect(csv).toContain("Подключить Метрику");
    metricaToken.mockResolvedValueOnce("private-test-value");
    const api = await render();
    expect(api).toContain("Проверить доступ к Метрике");
    expect(api).not.toContain("private-test-value");
    expect(metricaToken).toHaveBeenCalledTimes(2);
  });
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
      [{ id: "i1", slug: "vaza", title_ru: "Ваза", status: "reserved", reserved_here: true, sold_here: false, composition_verified: false }],
    ]);
  });

  it("подтверждение состава передаётся только для проверенной заявки", async () => {
    db.result = { data: [row({ id: "q1" }), row({ id: "q2" })], error: null };
    db.rpc = {
      data: [
        { inquiry_id: "q1", item_id: "i1", composition_verified: true },
        { inquiry_id: "q2", item_id: "i1", composition_verified: false },
      ],
      error: null,
    };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows.map((q) => q.linked_items[0].composition_verified)).toEqual([true, false]);
  });

  it("историческая продажа остаётся на сверке до подтверждения текущей связи", async () => {
    db.result = { data: [row({ id: "q1", status: "won" })], error: null };
    db.rpc = { data: [{
      inquiry_id: "q1", item_id: "i1", slug: "vaza", title_ru: "Ваза", status: "sold",
      reserved_here: false, sold_here: false, sale_needs_review: true,
    }], error: null };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows[0].linked_items[0]).toMatchObject({ status: "sold", sold_here: false, sale_needs_review: true });
  });

  it("ошибка RPC — заявки видны, предметов нет, флаг сбоя поднят, одна запись в лог", async () => {
    db.result = { data: [row({ id: "q1" })], error: null };
    db.rpc = { data: null, error: { message: "function inquiry_linked_items does not exist", code: "42883" } };
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows, linkedItemsFailed } = await listInquiries();
    expect(rows[0].linked_items).toEqual([]);
    expect(linkedItemsFailed).toBe(true);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(expect.any(String), { scope: "inquiryLinkedItems", code: "42883" });
  });
});

describe("инбокс: предметы заявок не загрузились (B11)", () => {
  const BANNER = "Не удалось загрузить предметы заявок: резерв временно недоступен. Обновите страницу.";
  const render = async () => {
    const { default: Page } = await import("@/app/(admin)/admin/inquiries/page");
    return renderToString(await Page({ searchParams: Promise.resolve({}) }));
  };

  it("RPC упал — заявки видны, один баннер role=alert над списком, резерв без кнопок", async () => {
    db.result = {
      data: [
        row({ id: "q1", customer_name: "Первый", item_id: "71000000-0000-4000-8000-000000000001" }),
        row({ id: "q2", customer_name: "Второй", items_snapshot: [{ slug: "vaza", title: "Ваза", price: null }] }),
        row({ id: "q3", customer_name: "Третий", type: "sell", source: "sell" }),
      ],
      error: null,
    };
    db.rpc = { data: null, error: { message: "timeout", code: "57014" } };
    const html = await render();
    expect(html).toContain("Первый");
    expect(html).toContain("Второй");
    expect(html.split(BANNER)).toHaveLength(2);
    expect(html).toMatch(new RegExp(`role="alert"[^>]*>${BANNER}`));
    expect(html.indexOf(BANNER)).toBeLessThan(html.indexOf("Первый"));
    // Карточка одна, для первой заявки в списке. Остальные доступны по ссылкам.
    expect(reservationProps.map((p) => [p.inquiryId, p.failed])).toEqual([
      ["q1", true],

    ]);
  });

  it("RPC ответил — баннера нет", async () => {
    db.result = { data: [row({ id: "q1" })], error: null };
    expect(await render()).not.toContain(BANNER);
  });
});

describe("инбокс заявок: фильтры и страницы", () => {
  it("с фильтрами и страницей пустой ответ — пустая страница, а не сбой", async () => {
    db.result = { data: [], error: null };
    const { listInquiries } = await import("@/lib/queries/admin");
    const res = await listInquiries({ status: "new", type: "waitlist", page: 2 });
    expect(res).toEqual({ rows: [], total: 0, linkedItemsFailed: false });
  });
});

describe("запросы админки не глотают ошибки молча", () => {
  // Было «пустой список и запись в лог»; теперь сбой — исключение (QueryError) и экран ошибки
  // админки, подробные проверки — tests/unit/admin-reads.test.ts.
  const fail = { message: "column inquiries.attribution does not exist", code: "42703" };

  it.each([
    "listInquiries",
    "listAdminItems",
    "getTaxonomyOptions",
    "getTaxonomyFull",
    "getDashboardCounts",
    "listAdminTestimonials",
  ] as const)("%s: сбой — исключение, по записи в лог на упавший запрос (scope и код, без текста БД)", async (name) => {
    db.result = { data: null, error: fail };
    const mod = await import("@/lib/queries/admin");
    await expect((mod[name] as () => Promise<unknown>)()).rejects.toBeInstanceOf(QueryError);
    // Каждый упавший запрос — ровно одна запись (у параллельных запросов scope свой у каждого).
    const scopes = logError.mock.calls.map(([, ctx]) => (ctx as { scope: string }).scope);
    expect(scopes.length).toBeGreaterThan(0);
    expect(new Set(scopes).size).toBe(scopes.length);
    for (const [message, ctx] of logError.mock.calls) {
      expect(ctx).toEqual({ scope: expect.stringMatching(new RegExp(`^${name}`)), code: "42703" });
      expect(String(message)).not.toContain(fail.message);
    }
  });

  it("getItemForEdit: строки нет — null без лога, сбой — исключение", async () => {
    const { getItemForEdit } = await import("@/lib/queries/admin");
    const id = "71000000-0000-4000-8000-000000000001";
    db.result = { data: null, error: null };
    expect(await getItemForEdit(id)).toBeNull();
    expect(logError).not.toHaveBeenCalled();
    db.result = { data: null, error: fail };
    await expect(getItemForEdit(id)).rejects.toBeInstanceOf(QueryError);
    expect(logError).toHaveBeenCalledWith(expect.any(QueryError), { scope: "getItemForEdit", code: "42703" });
  });
});
