import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: { siteUrl: "https://reliqua.ru" } }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

/**
 * Запросы к Supabase записываются цепочкой вызовов ([таблица, метод, аргументы]); ответ — по очереди
 * (db.queue), иначе db.result.
 */
type Reply = { data: unknown; error: unknown; count?: number };
const db = vi.hoisted(() => ({
  result: { data: null, error: null } as Reply,
  queue: [] as Reply[],
  calls: [] as { table: string; chain: [string, unknown[]][] }[],
}));
vi.mock("@/lib/supabase/server", () => {
  const query = (rec: { table: string; chain: [string, unknown[]][] }): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(db.queue.shift() ?? db.result).then(ok)
            : (...args: unknown[]) => {
                rec.chain.push([String(p), args]);
                return query(rec);
              },
      },
    );
  const start = (table: string) => {
    const rec = { table, chain: [] as [string, unknown[]][] };
    db.calls.push(rec);
    return query(rec);
  };
  return { createClient: async () => ({ from: start, rpc: (fn: string) => start(`rpc:${fn}`) }) };
});

const ID = "60000000-0000-4000-8000-000000000001";
const revalidated = () => revalidatePath.mock.calls.map((c) => c[0]);
const callsTo = (table: string) => db.calls.filter((c) => c.table === table);
const method = (c: { chain: [string, unknown[]][] }, name: string) => c.chain.find(([m]) => m === name)?.[1];

beforeEach(() => {
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
  logError.mockClear();
  db.queue.length = 0;
  db.calls.length = 0;
  db.result = { data: null, error: null };
});

describe("createTaxonomyTerm (C-11, C-14, C-20)", () => {
  it("категория создаётся скрытой и последней по порядку", async () => {
    db.queue.push({ data: [{ sort_order: 90 }], error: null }); // наибольший порядок в справочнике
    db.queue.push({ data: null, error: null }); // insert
    const { createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect(await createTaxonomyTerm("categories", { name_ru: "Часы" })).toEqual({ ok: true });
    const insert = callsTo("categories").map((c) => method(c, "insert")).find(Boolean);
    expect(insert?.[0]).toMatchObject({ name_ru: "Часы", slug: "chasi", is_visible: false, sort_order: 91 });
  });

  it("категория — видимой, если владелец так выбрал", async () => {
    db.queue.push({ data: [], error: null }, { data: null, error: null });
    const { createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await createTaxonomyTerm("categories", { name_ru: "Часы", is_visible: true });
    const insert = callsTo("categories").map((c) => method(c, "insert")).find(Boolean);
    expect(insert?.[0]).toMatchObject({ is_visible: true, sort_order: 0 });
    expect(revalidated()).toEqual(expect.arrayContaining(["/"]));
  });

  it("мастер: ревалидируются /brands и главная (блок мастеров)", async () => {
    db.queue.push({ data: [{ sort_order: 3 }], error: null }, { data: null, error: null });
    const { createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect(await createTaxonomyTerm("makers", { name_ru: "Гарднер" })).toEqual({ ok: true });
    expect(revalidated()).toEqual(expect.arrayContaining(["/admin/taxonomy", "/brands", "/"]));
    const insert = callsTo("makers").map((c) => method(c, "insert")).find(Boolean);
    expect(insert?.[0]).not.toHaveProperty("is_visible");
    expect(insert?.[0]).toMatchObject({ sort_order: 4 });
  });

  it("повтор названия: «Такое значение уже есть», а не про поле slug, которого нет", async () => {
    db.queue.push({ data: [], error: null }, { data: null, error: { code: "23505", message: "dup" } });
    const { createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await createTaxonomyTerm("techniques", { name_ru: "Роспись" });
    expect(res.error).toBe("Такое значение уже есть: «Роспись».");
    expect(res.error).not.toMatch(/slug/);
  });

  it("нет прав (42501) — «нет прав», а не «сбой сервера»", async () => {
    db.queue.push({ data: [], error: null }, { data: null, error: { code: "42501", message: "rls" } });
    const { createTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect((await createTaxonomyTerm("eras", { name_ru: "Модерн" })).error).toBe("Не удалось создать: нет прав.");
  });
});

describe("updateTaxonomyTerm: видимость раздела (C-11) и 42501", () => {
  it("категория: is_visible уходит в запись", async () => {
    db.queue.push({ data: { slug: "chasy" }, error: null }, { data: null, error: null, count: 1 });
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect(await updateTaxonomyTerm("categories", ID, { name_ru: "Часы", slug: "chasy", is_visible: true })).toEqual({
      ok: true,
    });
    const update = callsTo("categories").map((c) => method(c, "update")).find(Boolean);
    expect(update?.[0]).toMatchObject({ is_visible: true });
  });

  it("не категория: is_visible не пишется", async () => {
    db.queue.push({ data: { slug: "modern" }, error: null }, { data: null, error: null, count: 1 });
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    await updateTaxonomyTerm("eras", ID, { name_ru: "Модерн", slug: "modern", is_visible: true });
    const update = callsTo("eras").map((c) => method(c, "update")).find(Boolean);
    expect(update?.[0]).not.toHaveProperty("is_visible");
  });

  it("42501 — «нет прав»", async () => {
    db.queue.push({ data: { slug: "modern" }, error: null }, { data: null, error: { code: "42501", message: "rls" } });
    const { updateTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect((await updateTaxonomyTerm("eras", ID, { name_ru: "Модерн", slug: "modern" })).error).toBe(
      "Не удалось сохранить: нет прав.",
    );
  });
});

describe("deleteTaxonomyTerm: отказ называет предметы (C-12)", () => {
  it("раздел используется: до пяти предметов ссылками на редактирование", async () => {
    db.queue.push(
      { data: { slug: "farfor" }, error: null },
      { data: null, error: { code: "23503", message: "used", details: "7" } },
      {
        data: [
          { id: "90000000-0000-4000-8000-000000000001", title_ru: "Ваза" },
          { id: "90000000-0000-4000-8000-000000000002", title_ru: "Чашка" },
        ],
        error: null,
      },
    );
    const { deleteTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await deleteTaxonomyTerm("categories", ID);
    expect(res.error).toMatch(/^Нельзя удалить: запись используется \(7 предметов\)\./);
    expect(res.links).toEqual([
      { href: "/admin/items/90000000-0000-4000-8000-000000000001/edit", label: "Ваза" },
      { href: "/admin/items/90000000-0000-4000-8000-000000000002/edit", label: "Чашка" },
    ]);
    const items = callsTo("items")[0];
    expect(method(items, "eq")).toEqual(["category_id", ID]);
    expect(method(items, "limit")).toEqual([5]);
  });

  it("материал: предметы через item_materials", async () => {
    db.queue.push(
      { data: { slug: "bronza" }, error: null },
      { data: null, error: { code: "23503", message: "used", details: "1" } },
      { data: [{ item: { id: "90000000-0000-4000-8000-000000000003", title_ru: "Канделябр" } }], error: null },
    );
    const { deleteTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await deleteTaxonomyTerm("materials", ID);
    expect(res.links).toEqual([{ href: "/admin/items/90000000-0000-4000-8000-000000000003/edit", label: "Канделябр" }]);
    expect(method(callsTo("item_materials")[0], "eq")).toEqual(["material_id", ID]);
  });

  it("список не прочитан — отказ без ссылок, удаление всё равно не прошло", async () => {
    db.queue.push(
      { data: { slug: "farfor" }, error: null },
      { data: null, error: { code: "23503", message: "used", details: "2" } },
      { data: null, error: { code: "57014", message: "timeout" } },
    );
    const { deleteTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    const res = await deleteTaxonomyTerm("eras", ID);
    expect(res.error).toMatch(/^Нельзя удалить: запись используется \(2 предмета\)/);
    expect(res.links ?? []).toEqual([]);
  });

  it("42501 — «нет прав», без записи в журнал", async () => {
    db.queue.push({ data: { slug: "farfor" }, error: null }, { data: null, error: { code: "42501", message: "rls" } });
    const { deleteTaxonomyTerm } = await import("@/app/(admin)/admin/actions");
    expect((await deleteTaxonomyTerm("eras", ID)).error).toBe("Не удалось удалить: нет прав.");
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("saveItem: смена slug сбрасывает и старый адрес (C-13)", () => {
  it("старая карточка и прежние лендинги раздела, эпохи и мастера ревалидируются", async () => {
    db.queue.push(
      // предмет до сохранения
      {
        data: { slug: "vaza-old", status: "in_stock", category: { slug: "farfor" }, era: { slug: "modern" }, maker: null },
        error: null,
      },
      // save_item
      { data: ID, error: null },
      // предмет после сохранения
      {
        data: [{ slug: "vaza-new", status: "in_stock", category: { slug: "bronza" }, era: { slug: "modern" }, maker: null }],
        error: null,
      },
    );
    const fd = new FormData();
    fd.set("id", ID);
    fd.set("title_ru", "Ваза");
    fd.set("slug", "vaza-new");
    const { saveItem } = await import("@/app/(admin)/admin/actions");
    expect(await saveItem({}, fd)).toEqual({ ok: true });
    expect(revalidated()).toEqual(
      expect.arrayContaining(["/item/vaza-new", "/item/vaza-old", "/category/bronza", "/category/farfor", "/era/modern"]),
    );
  });
});

describe("updateInquiryStatus: после «Продано» (C-18)", () => {
  it.each(["lost", "new", "in_progress"])("предметы проданы по заявке — «%s» не ставится", async (status) => {
    db.queue.push({ data: [{ id: "r1" }], error: null }); // проданный резерв этой заявки
    const { updateInquiryStatus } = await import("@/app/(admin)/admin/actions");
    const res = await updateInquiryStatus(ID, status);
    expect(res.error).toBe("Предметы проданы по этой заявке — статус остаётся «Сделка».");
    expect(callsTo("inquiries").some((c) => method(c, "update"))).toBe(false);
  });

  it("«Сделка» после продажи — можно", async () => {
    db.result = { data: [], error: null, count: 1 };
    const { updateInquiryStatus } = await import("@/app/(admin)/admin/actions");
    expect(await updateInquiryStatus(ID, "won")).toEqual({ ok: true });
  });

  it("проверка продажи не прочиталась — статус не меняется", async () => {
    db.queue.push({ data: null, error: { code: "57014", message: "timeout" } });
    const { updateInquiryStatus } = await import("@/app/(admin)/admin/actions");
    const res = await updateInquiryStatus(ID, "lost");
    expect(res.error).toBe("Не удалось проверить резерв заявки. Попробуйте ещё раз.");
  });
});

describe("продажа по заявке отменена — заявка снова свободна (C-18, фикс 1)", () => {
  it("сервер: продажа считается, только пока предмет «Продано» (фильтр items.status)", async () => {
    db.queue.push({ data: [], error: null }); // резерв закрыт с sold, но предмет вернули в продажу
    db.result = { data: [], error: null, count: 1 };
    const { updateInquiryStatus } = await import("@/app/(admin)/admin/actions");
    expect(await updateInquiryStatus(ID, "lost")).toEqual({ ok: true });
    const guard = callsTo("item_reservations")[0];
    expect(method(guard, "select")).toEqual(["id, items!inner(status)"]);
    expect(guard.chain.filter(([m]) => m === "eq").map(([, a]) => a)).toEqual(
      expect.arrayContaining([["close_reason", "sold"], ["items.status", "sold"]]),
    );
  });

  it("инбокс: проданный и возвращённый «В наличии» предмет — не «продано здесь», резерв снова доступен", async () => {
    const Q = "72000000-0000-4000-8000-000000000001";
    const row = {
      id: Q, item_id: null, type: "reserve", status: "won", customer_name: "А", phone: null, email: null,
      telegram: null, message_ru: null, offer_amount: null, admin_note: null, total_estimate: null,
      items_snapshot: null, source: "cart", attribution: null, created_at: "2026-12-07T10:00:00Z", item: null,
    };
    db.queue.push(
      { data: [row], error: null, count: 1 }, // заявки страницы
      { data: [{ inquiry_id: Q, item_id: "i1", slug: "vaza", title_ru: "Ваза", status: "in_stock", reserved_here: false }], error: null }, // RPC
      { data: [{ inquiry_id: Q, item_id: "i1" }], error: null }, // резерв этой заявки закрыт с sold
    );
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows[0].linked_items[0]).toMatchObject({ status: "in_stock", sold_here: false });
    const { reservationActions } = await import("@/lib/admin/reservation");
    expect(reservationActions(rows[0].linked_items)).toMatchObject({ canReserve: true, soldHere: false });
  });

  it("инбокс: всё ещё «Продано» — «продано здесь»", async () => {
    const Q = "72000000-0000-4000-8000-000000000002";
    db.queue.push(
      { data: [{ id: Q, items_snapshot: null, attribution: null, item: null, status: "won" }], error: null, count: 1 },
      { data: [{ inquiry_id: Q, item_id: "i1", slug: "vaza", title_ru: "Ваза", status: "sold", reserved_here: false }], error: null },
      { data: [{ inquiry_id: Q, item_id: "i1" }], error: null },
    );
    const { listInquiries } = await import("@/lib/queries/admin");
    const { rows } = await listInquiries();
    expect(rows[0].linked_items[0]).toMatchObject({ sold_here: true });
  });
});
