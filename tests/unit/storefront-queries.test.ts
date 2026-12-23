import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Сбой БД на витрине — исключение, а не «страницы нет» / «каталог пуст» (CLAUDE.md §8).
 * Мок клиента запоминает цепочку каждого запроса; ответ на await даёт `respond(chain)`.
 */
type Call = [string, ...unknown[]];
type Res = { data: unknown; error: unknown };

const state = vi.hoisted(() => ({
  configured: true,
  chains: [] as Call[][],
  respond: (() => ({ data: [], error: null })) as (chain: Call[]) => Res,
  memo: new Map<unknown, Map<string, unknown>>(),
}));
const logError = vi.hoisted(() => vi.fn());

vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("@/lib/env", () => ({
  get isSupabaseConfigured() {
    return state.configured;
  },
  env: {},
}));
// React cache() вне React Server не мемоизирует; здесь — простая мемоизация по аргументам,
// чтобы увидеть, какие функции через неё обёрнуты.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <A extends unknown[], R>(fn: (...args: A) => R) =>
    (...args: A): R => {
      const byArgs = state.memo.get(fn) ?? new Map<string, unknown>();
      state.memo.set(fn, byArgs);
      const key = JSON.stringify(args);
      if (!byArgs.has(key)) byArgs.set(key, fn(...args));
      return byArgs.get(key) as R;
    },
}));
vi.mock("@/lib/supabase/static", () => {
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
  const start = (first: Call) => {
    const calls: Call[] = [first];
    state.chains.push(calls);
    return chain(calls);
  };
  return {
    createStaticClient: () => ({
      from: (t: string) => start(["from", t]),
      rpc: (name: string, args: unknown) => start(["rpc", name, args]),
    }),
  };
});

import { QueryError } from "@/lib/queries/result";
import {
  getItemBySlug,
  getLandingItems,
  getPublishedSlugs,
  getSitemapItems,
  searchCatalog,
  searchItems,
} from "@/lib/queries/items";
import {
  getJournalPost,
  getJournalSitemapEntries,
  getJournalSlugs,
  getTestimonialStats,
  listFeaturedJournalPosts,
  listJournalPosts,
  listRelatedItems,
  listTestimonials,
  searchJournalPosts,
} from "@/lib/queries/content";
import { categoryBrands, getBrandSlugs, getMakerBySlug, listBrands } from "@/lib/queries/makers";
import { getFactoryReference } from "@/lib/queries/marks";
import * as taxonomy from "@/lib/queries/taxonomy";
import {
  getLandingStats,
  getTaxonomySlugs,
  getTaxonomyTerm,
  listFooterCategories,
  listVisibleCategories,
} from "@/lib/queries/taxonomy";

const DB_DOWN = { data: null, error: { code: "57014", message: "canceling statement due to statement timeout" } };
const NETWORK = { data: null, error: { code: "", message: "TypeError: fetch failed" } };
const ok = (data: unknown): Res => ({ data, error: null });
const has = (chain: Call[], name: string, ...args: unknown[]) =>
  chain.some(([n, ...a]) => n === name && args.every((x, i) => Object.is(a[i], x) || JSON.stringify(a[i]) === JSON.stringify(x)));

beforeEach(() => {
  state.configured = true;
  state.chains.length = 0;
  state.respond = () => ok([]);
  state.memo.clear();
  logError.mockClear();
});

const EMPTY_STATS = { category: new Map(), era: new Map(), maker: new Map() };
const EMPTY_SEARCH = { items: [], total: 0, facets: { categories: [], eras: [], makers: [], materials: [], price: null } };

/** Всё, что витрина читает из БД: вызов, значение без env и значение на пустой БД. */
const storefront: [string, () => Promise<unknown>, unknown, unknown, Res][] = [
  ["searchItems", () => searchItems({}), EMPTY_SEARCH, EMPTY_SEARCH, ok(EMPTY_SEARCH)],
  ["getPublishedSlugs", () => getPublishedSlugs(), [], [], ok([])],
  ["getItemBySlug", () => getItemBySlug("vaza"), null, null, ok(null)],
  ["listJournalPosts", () => listJournalPosts(), [], [], ok([])],
  ["listFeaturedJournalPosts", () => listFeaturedJournalPosts(), [], [], ok([])],
  ["searchJournalPosts", () => searchJournalPosts("ваза"), [], [], ok([])],
  ["getJournalPost", () => getJournalPost("statya"), null, null, ok(null)],
  ["getJournalSlugs", () => getJournalSlugs(), [], [], ok([])],
  ["listRelatedItems", () => listRelatedItems("farfor", "vaza"), [], [], ok({ items: [], total: 0 })],
  ["listBrands", () => listBrands(), [], [], ok([])],
  ["categoryBrands", () => categoryBrands([{ slug: "a", name: "А", count: 2 }]), [], [], ok([])],
  ["getMakerBySlug", () => getMakerBySlug("kuznetsov"), null, null, ok(null)],
  ["getBrandSlugs", () => getBrandSlugs(), [], [], ok([])],
  ["getTaxonomyTerm", () => getTaxonomyTerm("categories", "farfor"), null, null, ok(null)],
  ["getTaxonomySlugs", () => getTaxonomySlugs("eras"), [], [], ok([])],
  ["listVisibleCategories", () => listVisibleCategories(), [], [], ok([])],
  ["getLandingItems", () => getLandingItems("category", "farfor"), EMPTY_SEARCH, EMPTY_SEARCH, ok(EMPTY_SEARCH)],
  ["searchCatalog", () => searchCatalog(JSON.stringify({ category: "farfor" })), EMPTY_SEARCH, EMPTY_SEARCH, ok(EMPTY_SEARCH)],
  ["getSitemapItems", () => getSitemapItems(), [], [], ok([])],
  ["getJournalSitemapEntries", () => getJournalSitemapEntries(), [], [], ok([])],
  ["getLandingStats", () => getLandingStats(), EMPTY_STATS, EMPTY_STATS, ok([])],
];

describe("запросы витрины", () => {
  describe.each(storefront)("%s", (name, run, unconfigured, empty, emptyResponse) => {
    it("ошибка БД — исключение, а не null / пустой список", async () => {
      state.respond = () => DB_DOWN;
      await expect(run()).rejects.toBeInstanceOf(QueryError);
      // Каждый упавший запрос — одна запись в лог; у listBrands их два, и оба падают.
      expect(logError).toHaveBeenCalledTimes(name === "listBrands" ? 2 : 1);
    });

    it("сетевая ошибка без кода — тоже исключение", async () => {
      state.respond = () => NETWORK;
      await expect(run()).rejects.toBeInstanceOf(QueryError);
    });

    it("нет строки / пустой список — null / []", async () => {
      state.respond = () => emptyResponse;
      expect(await run()).toEqual(empty);
      expect(logError).not.toHaveBeenCalled();
    });

    it("без env — прежнее пустое значение и ни одного запроса", async () => {
      state.configured = false;
      expect(await run()).toEqual(unconfigured);
      expect(state.chains).toHaveLength(0);
    });
  });
});

describe("поиск по slug: maybeSingle и мемоизация на запрос", () => {
  const lookups: [string, () => Promise<unknown>][] = [
    ["getItemBySlug", () => getItemBySlug("vaza")],
    ["getMakerBySlug", () => getMakerBySlug("kuznetsov")],
    ["getJournalPost", () => getJournalPost("statya")],
    ["getTaxonomyTerm", () => getTaxonomyTerm("categories", "farfor")],
  ];

  it.each(lookups)("%s — .maybeSingle(), а не .single()", async (_n, run) => {
    state.respond = () => ok(null);
    await run();
    expect(has(state.chains[0], "maybeSingle")).toBe(true);
    expect(has(state.chains[0], "single")).toBe(false);
  });

  it.each(lookups)("%s — через React cache(): generateMetadata и страница делят один запрос", async (_n, run) => {
    state.respond = () => ok(null);
    await run();
    await run();
    expect(state.chains).toHaveLength(1);
  });

  it.each([
    ["getLandingItems", () => getLandingItems("era", "modern")],
    ["searchCatalog", () => searchCatalog(JSON.stringify({ q: "ваза", limit: 24 }))],
    ["listVisibleCategories", () => listVisibleCategories()],
  ] as [string, () => Promise<unknown>][])(
    "%s — через React cache(): generateMetadata / layout и страница делят один запрос",
    async (_n, run) => {
      state.respond = () => ok(EMPTY_SEARCH);
      await run();
      await run();
      expect(state.chains).toHaveLength(1);
    },
  );

  it("getLandingItems и searchCatalog передают фильтры в search_items как есть", async () => {
    state.respond = () => ok(EMPTY_SEARCH);
    await getLandingItems("maker", "kuznetsov");
    await searchCatalog(JSON.stringify({ category: "farfor", limit: 24, offset: 24 }));
    expect(has(state.chains[0], "rpc", "search_items", { filters: { maker: "kuznetsov", limit: 48 } })).toBe(true);
    expect(has(state.chains[1], "rpc", "search_items", { filters: { category: "farfor", limit: 24, offset: 24 } })).toBe(true);
  });

  it("getItemBySlug — найденная строка разворачивается в ItemDetail", async () => {
    state.respond = () =>
      ok({ slug: "vaza", category: [{ slug: "farfor", name_ru: "Фарфор" }], era: null, maker: null, materials: [], techniques: [], images: [] });
    expect(await getItemBySlug("vaza")).toMatchObject({ slug: "vaza", category: { slug: "farfor" }, images: [] });
  });
});

describe("ссылка со страницы фабрики на профиль бренда", () => {
  it.each([
    [true, "История", true],
    [true, "", true],
    [true, null, false],
    [false, "История", false],
  ])("show_in_store=%s, bio_ru=%s → %s", async (show_in_store, bio_ru, expected) => {
    state.respond = (chain) => has(chain, "from", "makers")
      ? ok({ id: "m1", slug: "new-name", show_in_store, bio_ru })
      : ok([]);
    const factory = await getFactoryReference("new-name");
    expect(factory).toMatchObject({ slug: "new-name", has_brand_page: expected });
    expect(factory).not.toHaveProperty("bio_ru");
    expect(state.chains.map((chain) => chain[0][1])).toEqual(["makers", "marks"]);
    expect(state.chains[0]).toContainEqual(["select", expect.stringContaining("bio_ru")]);
  });
});

describe("searchItems — RPC search_items", () => {
  it("data === null без ошибки — исключение (RPC всегда возвращает объект)", async () => {
    state.respond = () => ok(null);
    await expect(searchItems({})).rejects.toBeInstanceOf(QueryError);
  });

  it("PostgREST PGRST202 (функции нет — код впереди миграции) — исключение", async () => {
    state.respond = () => ({ data: null, error: { code: "PGRST202", message: "Could not find the function" } });
    await expect(searchItems({ q: "ваза" })).rejects.toMatchObject({ scope: "items.search", code: "PGRST202" });
  });
});

describe("запасные запросы — только на пустой результат, не на ошибку", () => {
  it("журнал: при равных датах сортировка по уникальному адресу до ограничения выборки", async () => {
    state.respond = () => ok([]);
    await listJournalPosts(4);
    await listFeaturedJournalPosts(4);
    await searchJournalPosts("ваза", 4);
    expect(state.chains).toHaveLength(5);
    for (const chain of state.chains) {
      expect(chain.filter(([op]) => op === "order" || op === "limit")).toEqual([
        ["order", "published_at", { ascending: false }],
        ["order", "slug", { ascending: true }],
        ["limit", 4],
      ]);
    }
  });

  it("listFeaturedJournalPosts: «в топе» упал — исключение, без запроса последних", async () => {
    state.respond = () => DB_DOWN;
    await expect(listFeaturedJournalPosts()).rejects.toBeInstanceOf(QueryError);
    expect(state.chains).toHaveLength(1);
  });

  it("listFeaturedJournalPosts: «в топе» пусто — последние статьи", async () => {
    const latest = [{ slug: "b" }];
    state.respond = (c) => (has(c, "eq", "is_featured", true) ? ok([]) : ok(latest));
    expect(await listFeaturedJournalPosts()).toEqual(latest);
    expect(state.chains).toHaveLength(2);
  });

  it("listFeaturedJournalPosts: «в топе» есть — без второго запроса", async () => {
    state.respond = () => ok([{ slug: "a" }]);
    expect(await listFeaturedJournalPosts()).toEqual([{ slug: "a" }]);
    expect(state.chains).toHaveLength(1);
  });

  it("searchJournalPosts: полнотекстовый упал — исключение, без ILIKE", async () => {
    state.respond = () => DB_DOWN;
    await expect(searchJournalPosts("ваза")).rejects.toBeInstanceOf(QueryError);
    expect(state.chains).toHaveLength(1);
  });

  it("searchJournalPosts: полнотекстовый пуст — ILIKE; ошибка ILIKE — исключение", async () => {
    state.respond = (c) => (has(c, "textSearch") ? ok([]) : DB_DOWN);
    await expect(searchJournalPosts("ваза")).rejects.toBeInstanceOf(QueryError);
    expect(state.chains).toHaveLength(2);
    expect(has(state.chains[1], "ilike")).toBe(true);
  });

  it("searchJournalPosts: полнотекстовый пуст — находки ILIKE", async () => {
    state.respond = (c) => (has(c, "textSearch") ? ok([]) : ok([{ slug: "c" }]));
    expect(await searchJournalPosts("ваза")).toEqual([{ slug: "c" }]);
  });
});

describe("ссылки на бренды в разделе", () => {
  it("оставляет профили витрины с предметами этого раздела в порядке убывания числа предметов", async () => {
    const a = { slug: "a", name: "А", count: 1 };
    const b = { slug: "b", name: "Б", count: 3 };
    state.respond = () => ok([{ slug: "a" }, { slug: "b" }]);
    expect(await categoryBrands([a, b, { ...a, slug: "ref" }, { ...b, slug: "empty", count: 0 }])).toEqual([b, a]);
    expect(has(state.chains[0], "in", "slug", ["b", "a", "ref"])).toBe(true);
    expect(has(state.chains[0], "eq", "show_in_store", true)).toBe(true);
    expect(has(state.chains[0], "not", "bio_ru", "is", null)).toBe(true);
  });

  it("без производителей нет дополнительного запроса", async () => {
    expect(await categoryBrands([])).toEqual([]);
    expect(state.chains).toHaveLength(0);
  });
});

describe("listBrands — два запроса", () => {
  const makers = [{ id: "m1", slug: "kuznetsov" }];

  it("упали мастера — исключение", async () => {
    state.respond = (c) => (c[0][1] === "makers" ? DB_DOWN : ok([]));
    await expect(listBrands()).rejects.toBeInstanceOf(QueryError);
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it("упали предметы (счётчики) — исключение, а не нули", async () => {
    state.respond = (c) => (c[0][1] === "items" ? DB_DOWN : ok(makers));
    await expect(listBrands()).rejects.toBeInstanceOf(QueryError);
  });

  it("счётчики предметов читаются постранично, полностью", async () => {
    const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ maker_id: (from + i) % 2 ? "m2" : "m1" }));
    state.respond = (c) => {
      if (c[0][1] === "makers") return ok(makers);
      const range = c.find(([n]) => n === "range") as Call;
      return ok(range[1] === 0 ? page(0, 1000) : range[1] === 1000 ? page(1000, 1) : []);
    };
    expect(await listBrands()).toEqual([{ ...makers[0], item_count: 501 }]);
    const itemChains = state.chains.filter((c) => c[0][1] === "items");
    // Две страницы со строками и одна пустая: пейджер читает до пустой.
    expect(itemChains).toHaveLength(3);
    expect(itemChains.every((c) => has(c, "order", "id"))).toBe(true);
  });
});

describe("listRelatedItems", () => {
  it("только в наличии и не сам предмет", async () => {
    state.respond = () =>
      ok({ items: [{ slug: "vaza", status: "in_stock" }, { slug: "b", status: "sold" }, { slug: "c", status: "in_stock" }] });
    expect(await listRelatedItems("farfor", "vaza")).toEqual([{ slug: "c", status: "in_stock" }]);
  });

  it("без раздела — пусто и без запроса", async () => {
    expect(await listRelatedItems(null, "vaza")).toEqual([]);
    expect(state.chains).toHaveLength(0);
  });
});

describe("отзывы и разделы подвала — намеренное исключение: блоки не главные, их читает layout витрины", () => {
  it("listTestimonials: ошибка — пустой список и запись в лог, без исключения", async () => {
    state.respond = () => DB_DOWN;
    expect(await listTestimonials()).toEqual([]);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "testimonials.list", code: "57014" });
  });

  it("getTestimonialStats: ошибка — нули и запись в лог, без исключения", async () => {
    state.respond = () => NETWORK;
    expect(await getTestimonialStats()).toEqual({ ratingValue: 0, reviewCount: 0 });
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it("getTestimonialStats: средняя оценка проверенных", async () => {
    state.respond = () => ok([{ rating: 5 }, { rating: 4 }]);
    expect(await getTestimonialStats()).toEqual({ ratingValue: 4.5, reviewCount: 2 });
  });

  it("listFooterCategories (подвал): ошибка — пустой список и запись в лог, без исключения", async () => {
    state.respond = () => DB_DOWN;
    expect(await listFooterCategories()).toEqual([]);
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it("listFooterCategories: видимые разделы по порядку", async () => {
    state.respond = () => ok([{ slug: "farfor", name_ru: "Фарфор" }]);
    expect(await listFooterCategories()).toEqual([{ slug: "farfor", name_ru: "Фарфор" }]);
    expect(has(state.chains[0], "eq", "is_visible", true)).toBe(true);
  });

  it("без env — пусто и ни одного запроса", async () => {
    state.configured = false;
    expect(await listFooterCategories()).toEqual([]);
    expect(await listTestimonials()).toEqual([]);
    expect(await getTestimonialStats()).toEqual({ ratingValue: 0, reviewCount: 0 });
    expect(state.chains).toHaveLength(0);
  });
});

describe("списки для sitemap и generateStaticParams — постранично, без усечения", () => {
  const slugLists: [string, () => Promise<unknown[]>][] = [
    ["getPublishedSlugs", () => getPublishedSlugs()],
    ["getTaxonomySlugs", () => getTaxonomySlugs("categories")],
    ["getBrandSlugs", () => getBrandSlugs()],
    ["getJournalSlugs", () => getJournalSlugs()],
    ["getSitemapItems", () => getSitemapItems()],
    ["getJournalSitemapEntries", () => getJournalSitemapEntries()],
  ];

  it.each(slugLists)("%s — больше одной страницы читается целиком, в устойчивом порядке", async (_n, run) => {
    state.respond = (c) => {
      const range = c.find(([n]) => n === "range") as Call;
      const from = range[1] as number;
      const n = from === 0 ? 1000 : from === 1000 ? 7 : 0;
      return ok(Array.from({ length: n }, (_, i) => ({ slug: `s${from + i}`, updated_at: "2026-12-06" })));
    };
    expect(await run()).toHaveLength(1007);
    // Две страницы со строками и одна пустая: пейджер читает до пустой.
    expect(state.chains).toHaveLength(3);
    expect(state.chains.every((c) => has(c, "order", "slug"))).toBe(true);
  });

  it.each(slugLists)("%s — больше 50 000 строк — исключение, а не усечённый список", async (_n, run) => {
    state.respond = () => ok(Array.from({ length: 1000 }, (_, i) => ({ slug: `s${i}`, updated_at: "x" })));
    await expect(run()).rejects.toMatchObject({ code: "ROW_LIMIT" });
    // 50 полных страниц и запрос одной строки сверх лимита (max + 1).
    expect(state.chains).toHaveLength(51);
  });
});

it("listTaxonomyTerms удалён — у него не было ни одного вызова", () => {
  expect("listTaxonomyTerms" in taxonomy).toBe(false);
});

describe("scope в журнале — у каждого запроса свой", () => {
  it("бренд-мастер (makers.ts) и справочник «мастера» (taxonomy.ts) пишут разные scope", async () => {
    state.respond = () => DB_DOWN;
    const runs = [
      () => getMakerBySlug("kuznetsov"),
      () => getTaxonomyTerm("makers", "kuznetsov"),
      () => getBrandSlugs(),
      () => getTaxonomySlugs("makers"),
    ];
    const scopes: string[] = [];
    for (const run of runs) scopes.push(((await run().catch((e: unknown) => e)) as QueryError).scope);
    expect(scopes.every(Boolean)).toBe(true);
    expect(new Set(scopes).size).toBe(runs.length);
  });
});

describe("журнал: статья с датой публикации в будущем на витрине не видна (W2-P, как в админке)", () => {
  const journalReads: [string, () => Promise<unknown>][] = [
    ["listJournalPosts", () => listJournalPosts()],
    ["listFeaturedJournalPosts", () => listFeaturedJournalPosts()],
    ["searchJournalPosts", () => searchJournalPosts("ваза")],
    ["getJournalPost", () => getJournalPost("statya")],
    ["getJournalSlugs", () => getJournalSlugs()],
    ["getJournalSitemapEntries", () => getJournalSitemapEntries()],
  ];

  it.each(journalReads)("%s: каждый запрос к journal_posts — published_at <= сейчас", async (_n, run) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T10:00:00.000Z"));
    try {
      state.respond = () => ok([]);
      await run().catch(() => undefined);
    } finally {
      vi.useRealTimers();
    }
    const reads = state.chains.filter((c) => c[0][0] === "from" && c[0][1] === "journal_posts");
    expect(reads.length).toBeGreaterThan(0);
    for (const chain of reads) {
      expect(has(chain, "lte", "published_at", "2026-12-07T10:00:00.000Z"), JSON.stringify(chain)).toBe(true);
    }
  });
});

describe("датировка в каталоге", () => {
  const page = { ...EMPTY_SEARCH, total: 2, items: [{ id: "a" }, { id: "b", era: "Барокко" }] };
  it("добавляет даты одним запросом по ID без перестановки результатов", async () => {
    state.respond = (chain) => has(chain, "from", "items")
      ? ok([{ id: "b", year_made_text: "около 1700" }, { id: "a", year_made_text: "1941 год" }])
      : ok(page);
    const { items } = await searchCatalog("{}");
    expect(state.chains).toHaveLength(2);
    expect(state.chains[1]).toContainEqual(["in", "id", ["a", "b"]]);
    expect(items).toEqual([
      { id: "a", year_made_text: "1941 год" },
      { id: "b", era: "Барокко", year_made_text: "около 1700" },
    ]);
  });

  it("сохраняет предметы и эпоху при сбое дополнительного запроса", async () => {
    state.respond = (chain) => has(chain, "from", "items") ? DB_DOWN : ok(page);
    await expect(searchCatalog("{}")).resolves.toEqual(page);
  });
});
