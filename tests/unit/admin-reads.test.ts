import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Чтения админки: сбой БД — исключение (QueryError, одна запись в лог), а не «пусто» / «не найдено»
 * (CLAUDE.md §8, §10). Иначе владелец видит пустой список, а форма предмета без справочников
 * при сохранении снимает с предмета категорию, эпоху, мастера, материалы и техники.
 * Мок клиента запоминает цепочку каждого запроса; ответ на await — `respond(chain)`.
 */
type Call = [string, ...unknown[]];
type Res = { data: unknown; error: unknown; count?: number | null };

const state = vi.hoisted(() => ({
  configured: true,
  chains: [] as Call[][],
  respond: (() => ({ data: [], error: null, count: 0 })) as (chain: Call[]) => Res,
  rpc: (() => ({ data: [], error: null })) as () => Res,
}));
const logError = vi.hoisted(() => vi.fn());

vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/env", () => ({
  get isSupabaseConfigured() {
    return state.configured;
  },
  env: {},
}));
vi.mock("@/lib/supabase/server", () => {
  const chain = (calls: Call[]): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown, fail: (e: unknown) => unknown) =>
                Promise.resolve()
                  .then(() => state.respond(calls))
                  .then(ok, fail)
            : (...args: unknown[]) => {
                calls.push([String(p), ...args]);
                return chain(calls);
              },
      },
    );
  return {
    createClient: async () => ({
      from: (t: string) => {
        const calls: Call[] = [["from", t]];
        state.chains.push(calls);
        return chain(calls);
      },
      rpc: async (name: string, args: unknown) => {
        state.chains.push([["rpc", name, args]]);
        return state.rpc();
      },
    }),
  };
});

import { QueryError } from "@/lib/queries/result";
import {
  getAdminCatalog,
  getDashboardCounts,
  getItemForEdit,
  getTaxonomyFull,
  getTaxonomyOptions,
  listAdminItems,
  listAdminTestimonials,
  listInquiries,
} from "@/lib/queries/admin";
import { getJournalForEdit, listAdminJournal } from "@/lib/queries/admin-journal";
import { listSubscribers } from "@/lib/queries/admin-subscribers";
import { listAdminSources } from "@/lib/queries/admin-reference";

const DB_DOWN: Res = { data: null, error: { code: "57014", message: "canceling statement due to statement timeout" } };
const PAST_END: Res = { data: null, error: { code: "PGRST103", message: "Requested range not satisfiable" }, count: 40 };
const ok = (data: unknown, count: number | null = null): Res => ({ data, error: null, count });
const table = (c: Call[]) => c[0][1] as string;
const ID = "71000000-0000-4000-8000-000000000001";

beforeEach(() => {
  state.configured = true;
  state.chains.length = 0;
  state.respond = () => ok([], 0);
  state.rpc = () => ok([]);
  logError.mockClear();
});

async function expectQueryError(run: () => Promise<unknown>, scope?: string | RegExp) {
  const thrown = await run().then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(thrown).toBeInstanceOf(QueryError);
  if (scope) expect((thrown as QueryError).scope).toMatch(scope);
  expect((thrown as QueryError).code).toBe("57014");
  // Одна запись в лог: scope и код, без текста ошибки БД.
  expect(logError).toHaveBeenCalledTimes(1);
  expect(logError.mock.calls[0][1]).toEqual({ scope: (thrown as QueryError).scope, code: "57014" });
}

describe("справочники для формы предмета (B5)", () => {
  it.each(["categories", "eras", "makers", "materials", "techniques"])(
    "getTaxonomyOptions: упал запрос к %s — исключение, а не пустые списки",
    async (failing) => {
      state.respond = (c) => (table(c) === failing ? DB_DOWN : ok([{ id: "1", slug: "a", name_ru: "А" }]));
      await expectQueryError(() => getTaxonomyOptions(), new RegExp(`^getTaxonomyOptions\\.${failing}$`));
    },
  );

  it("getTaxonomyOptions: всё прочитано — списки на месте", async () => {
    state.respond = () => ok([{ id: "1", slug: "a", name_ru: "А" }]);
    const o = await getTaxonomyOptions();
    expect(o.categories).toHaveLength(1);
    expect(o.techniques).toHaveLength(1);
  });

  it.each(["categories", "makers", "techniques"])(
    "getTaxonomyFull: упал запрос к %s — исключение",
    async (failing) => {
      state.respond = (c) => (table(c) === failing ? DB_DOWN : ok([]));
      await expectQueryError(() => getTaxonomyFull(), new RegExp(`^getTaxonomyFull\\.${failing}$`));
    },
  );
});

describe("списки админки (B9)", () => {
  it("ссылки словаря входят в счётчик источника без отдельного запроса", async () => {
    state.respond = () => ok([
      { g: [{ count: 1 }] },
      { m: [{ count: 1 }], f: [{ count: 2 }], c: [{ count: 3 }], g: [{ count: 4 }] },
    ], 2);
    const { rows } = await listAdminSources();
    expect(rows.map((source) => source.uses)).toEqual([1, 10]);
    expect(state.chains).toHaveLength(1);
    expect(state.chains[0]).toContainEqual([
      "select", expect.stringContaining("g:glossary_sources(count)"), { count: "exact" },
    ]);
  });

  const lists: [string, () => Promise<unknown>][] = [
    ["listAdminSources", () => listAdminSources()],
    ["listAdminItems", () => listAdminItems()],
    ["listInquiries", () => listInquiries()],
    ["listSubscribers", () => listSubscribers()],
    ["listAdminJournal", () => listAdminJournal()],
    ["listAdminTestimonials", () => listAdminTestimonials()],
  ];

  it.each(lists)("%s: сбой БД — исключение, а не пустой список", async (name, run) => {
    state.respond = () => DB_DOWN;
    await expectQueryError(run, name);
  });

  const paged: [string, () => Promise<{ rows: unknown[]; total: number }>][] = [
    ["listAdminItems", () => listAdminItems({ page: 9 })],
    ["listInquiries", () => listInquiries({ page: 9 })],
    ["listSubscribers", () => listSubscribers({ page: 9 })],
  ];

  it.each(paged)("%s: PGRST103 (страница за концом) — пустая страница, не сбой", async (_n, run) => {
    state.respond = () => PAST_END;
    const res = await run();
    expect(res.rows).toEqual([]);
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("устойчивый порядок страниц (ADM-6): последний ключ сортировки — id", () => {
  const orders = (c: Call[]) => c.filter(([n]) => n === "order").map(([, col]) => col);
  it.each([
    ["listAdminItems", () => listAdminItems({ page: 2 }), ["updated_at", "id"]],
    ["listInquiries", () => listInquiries({ page: 2 }), ["created_at", "id"]],
    ["listSubscribers", () => listSubscribers({ page: 2 }), ["created_at", "id"]],
  ] as const)("%s: order(…) → order(id) → range", async (_n, run, expected) => {
    await run();
    const c = state.chains[0];
    expect(orders(c)).toEqual(expected);
    const names = c.map(([n]) => n);
    expect(names.lastIndexOf("order")).toBeLessThan(names.indexOf("range"));
  });
});

describe("страницы правки (B10)", () => {
  const edits: [string, (id: string) => Promise<unknown>][] = [
    ["getItemForEdit", getItemForEdit],
    ["getJournalForEdit", getJournalForEdit],
  ];

  it.each(edits)("%s: строки нет — null (страница 404), без записи в лог", async (_n, run) => {
    state.respond = () => ok(null);
    expect(await run(ID)).toBeNull();
    expect(logError).not.toHaveBeenCalled();
    expect(state.chains[0].some(([n]) => n === "maybeSingle")).toBe(true);
  });

  it.each(edits)("%s: сбой БД — исключение, а не «не найдено»", async (name, run) => {
    state.respond = () => DB_DOWN;
    await expectQueryError(() => run(ID), name);
  });

  it("getItemForEdit: не-uuid в адресе — null без запроса к БД", async () => {
    expect(await getItemForEdit("not-a-uuid")).toBeNull();
    expect(state.chains).toHaveLength(0);
  });
});

describe("каталог админки: счётчики вкладок", () => {
  const counts: Record<string, number> = { draft: 2, in_stock: 60, reserved: 1, sold: 4, archived: 3 };
  const statusOf = (c: Call[]) => c.find(([n, col]) => n === "eq" && col === "status")?.[2] as string | undefined;

  it.each([
    [{}, 8, 70],
    [{ status: "sold" }, 7, 4],
    [{ task: "size" }, 6, 63],
    [{ task: "photo", status: "in_stock" }, 5, 60],
    [{ task: "size", status: "archived" }, 5, 0],
  ] as const)("фильтры %j — %i запросов вместе со справочниками", async (filters, requests, total) => {
    let started: number | undefined;
    state.respond = (c) => {
      started ??= state.chains.length;
      if (table(c) !== "items") return ok([{ id: ID }]);
      const status = statusOf(c);
      return ok([], status ? counts[status] : total);
    };
    const result = await getAdminCatalog({ ...filters, q: "Ваза" }, 2);
    expect(result.total).toBe(total);
    expect(result.counts).toEqual("task" in filters ? { ...counts, sold: 0, archived: 0 } : counts);
    expect(result.options).toMatchObject({ categories: [{ id: ID }], makers: [{ id: ID }] });
    expect(started).toBe(requests);
    expect(state.chains).toHaveLength(requests);
    for (const c of state.chains.filter((c) => table(c) === "items")) {
      expect(c).toContainEqual(["ilike", "title_ru", "%Ваза%"]);
      if ("task" in filters) expect(["sold", "archived"]).not.toContain(statusOf(c));
      if (c.some(([n]) => n === "range")) {
        expect(c).toContainEqual(["range", 50, 99]);
        expect(statusOf(c)).toBe("status" in filters ? filters.status : undefined);
      } else {
        expect(c.find(([n]) => n === "select")?.[2]).toEqual({ count: "exact", head: true });
        if ("status" in filters) expect(statusOf(c)).not.toBe(filters.status);
      }
    }
  });

  it("ошибка счётчика другой вкладки не подменяется нулём", async () => {
    state.respond = (c) => statusOf(c) === "reserved" ? DB_DOWN : ok([], 1);
    await expectQueryError(() => getAdminCatalog({ status: "in_stock" }, 1), "countAdminItems.reserved");
  });
});

describe("дашборд (D3)", () => {
  it("счётчики без чтения строк: count exact, head, по статусу", async () => {
    const counts: Record<string, number> = { draft: 2, in_stock: 30, reserved: 1, sold: 4, archived: 0 };
    state.respond = (c) => {
      const status = c.find(([n, col]) => n === "eq" && col === "status")?.[2] as string;
      return { data: null, error: null, count: table(c) === "inquiries" ? 5 : counts[status] };
    };
    expect(await getDashboardCounts()).toEqual({ byStatus: counts, newInquiries: 5 });
    for (const c of state.chains) {
      expect(c.find(([n]) => n === "select")).toEqual(["select", "*", { count: "exact", head: true }]);
    }
    const inquiries = state.chains.filter((c) => table(c) === "inquiries");
    expect(inquiries).toHaveLength(1);
    expect(inquiries[0]).toContainEqual(["eq", "status", "new"]);
  });

  it("сбой любого счётчика — исключение, а не нули", async () => {
    state.respond = (c) =>
      c.some(([n, col, v]) => n === "eq" && col === "status" && v === "sold") ? DB_DOWN : { data: null, error: null, count: 1 };
    await expectQueryError(() => getDashboardCounts(), /^getDashboardCounts\./);
  });
});

describe("предметы заявок (B11)", () => {
  const inquiry = (id: string) => ({ id, type: "reserve", status: "new", customer_name: "Аноним", created_at: "2026-12-06T10:00:00Z" });

  it("RPC ответил — linkedItemsFailed: false", async () => {
    state.respond = () => ok([inquiry("q1")], 1);
    const res = await listInquiries();
    expect(res.linkedItemsFailed).toBe(false);
    expect(logError).not.toHaveBeenCalled();
  });

  it("RPC упал — заявки на месте, флаг поднят, одна запись в лог (scope и код)", async () => {
    state.respond = () => ok([inquiry("q1"), inquiry("q2")], 2);
    state.rpc = () => ({ data: null, error: { code: "57014", message: "timeout; details with data" } });
    const res = await listInquiries();
    expect(res.rows.map((r) => r.id)).toEqual(["q1", "q2"]);
    expect(res.total).toBe(2);
    expect(res.linkedItemsFailed).toBe(true);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "inquiryLinkedItems", code: "57014" });
    expect(String(logError.mock.calls[0][0])).not.toContain("details");
  });

  it("нет заявок — RPC не вызывается, флаг опущен", async () => {
    const res = await listInquiries();
    expect(res).toEqual({ rows: [], total: 0, linkedItemsFailed: false });
    expect(state.chains.some((c) => c[0][0] === "rpc")).toBe(false);
  });
});

describe("без env — пустое значение, ни одного запроса", () => {
  it("все чтения админки", async () => {
    state.configured = false;
    expect(await getTaxonomyOptions()).toEqual({ categories: [], eras: [], makers: [], materials: [], techniques: [] });
    expect(await getTaxonomyFull()).toEqual({ categories: [], eras: [], makers: [], materials: [], techniques: [] });
    expect(await listAdminItems()).toEqual({ rows: [], total: 0 });
    expect(await listInquiries()).toEqual({ rows: [], total: 0, linkedItemsFailed: false });
    expect(await listSubscribers()).toEqual({ rows: [], total: 0 });
    expect(await listAdminJournal()).toEqual([]);
    expect(await listAdminTestimonials()).toEqual([]);
    expect(await getItemForEdit(ID)).toBeNull();
    expect(await getJournalForEdit(ID)).toBeNull();
    expect(await getDashboardCounts()).toEqual({ byStatus: {}, newInquiries: 0 });
    expect(state.chains).toHaveLength(0);
    expect(logError).not.toHaveBeenCalled();
  });
});
