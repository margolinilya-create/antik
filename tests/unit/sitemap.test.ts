import { beforeEach, describe, expect, it, vi } from "vitest";

/** sitemap.xml идёт через настоящие запросы витрины; мок — только клиент Supabase. */
type Call = [string, ...unknown[]];
type Res = { data: unknown; error: unknown };

const state = vi.hoisted(() => ({
  respond: (() => ({ data: [], error: null })) as (chain: Call[]) => Res,
  calls: [] as Call[][],
}));

vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/env", () => ({
  isSupabaseConfigured: true,
  env: { siteUrl: "https://reliqua.test", supabaseStorageUrl: "https://storage.test" },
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
                  .then(() => {
                    state.calls.push(calls);
                    return state.respond(calls);
                  })
                  .then(ok, fail)
            : (...args: unknown[]) => {
                calls.push([String(p), ...args]);
                return chain(calls);
              },
      },
    );
  return { createStaticClient: () => ({ from: (t: string) => chain([["from", t]]) }) };
});

import sitemap from "@/app/sitemap";

const table = (c: Call[]) => c[0][1] as string;
const select = (c: Call[]) => String(c.find(([n]) => n === "select")?.[1] ?? "");
const rangeFrom = (c: Call[]) => (c.find(([n]) => n === "range")?.[1] as number | undefined) ?? 0;
/** Запрос: предметы для sitemap (с фото), счётчики лендингов, статьи. */
const kind = (c: Call[]) =>
  table(c) === "items" ? (select(c).includes("item_images") ? "items" : "landings") : table(c);

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
/** Семь фото вперемешку: в sitemap — все, обложка (первая по sort_order) первой. */
const IMAGES = [4, 2, 6, 0, 5, 1, 3].map((n) => ({
  storage_path: `items/${ID}/photo-${n}.webp`,
  sort_order: n,
  is_primary: n === 0,
}));

/** Предметы лендингов: у фарфора два (даты разные), у модерна и Кузнецова — по одному. */
const LANDING_ROWS = [
  { updated_at: "2026-12-01T10:00:00Z", category: { slug: "farfor" }, era: null, maker: { slug: "kuznetsov", show_in_store: true } },
  { updated_at: "2026-12-05T10:00:00Z", category: { slug: "farfor" }, era: { slug: "modern" }, maker: null },
  { updated_at: "2026-11-20T10:00:00Z", category: { slug: "samovary" }, era: null, maker: [{ slug: "reference-only", show_in_store: false }] },
];

/** Марки: полная (текст ≥ 300 и источник) и тонкая — у тонкой нет своей страницы в sitemap. */
const MAKER = { slug: "meissen", country_code: "DE", reference_updated_at: "2026-11-01T10:00:00Z" };
const MARK_ROWS = [
  {
    slug: "mechi", status: "published", updated_at: "2026-12-02T10:00:00Z", description_ru: "а".repeat(300),
    maker: MAKER, sources: [{ source_id: "s1" }], images: [{ storage_path: `marks/${ID}/mechi.webp`, sort_order: 0 }],
  },
  {
    slug: "tonkaya", status: "published", updated_at: "2026-12-04T10:00:00Z", description_ru: "коротко",
    maker: MAKER, sources: [], images: [],
  },
];

/** Ответ «БД жива»: у предметов две страницы; дальше пусто. */
function healthy(c: Call[]): Res {
  const from = rangeFrom(c);
  switch (kind(c)) {
    case "items": {
      // Как настоящий сервер: строки кончаются — страница пустая (пейджер читает до пустой).
      const n = from === 0 ? 1000 : from === 1000 ? 2 : 0;
      return {
        data: Array.from({ length: n }, (_, i) => ({
          slug: `item-${from + i}`,
          updated_at: "2026-12-06T10:00:00Z",
          images: from + i === 0 ? IMAGES : from + i === 1 ? [IMAGES[3]] : [],
        })),
        error: null,
      };
    }
    case "landings":
      return { data: from === 0 ? LANDING_ROWS : [], error: null };
    case "journal_posts":
      return {
        data:
          from === 0
            ? [
                { slug: "kak-otlichit", published_at: "2026-10-01T10:00:00Z", updated_at: "2026-11-02T10:00:00Z" },
                { slug: "bez-pravki", published_at: "2026-10-03T10:00:00Z", updated_at: null },
              ]
            : [],
        error: null,
      };
    case "marks":
      return { data: from === 0 ? MARK_ROWS : [], error: null };
    case "dating_clues":
      // Надпись — по тому же порогу, что марка: полная попадает в sitemap, тонкая — нет.
      return {
        data:
          from === 0
            ? [
                { slug: "bavaria", updated_at: "2026-12-03T10:00:00Z", explanation_ru: "б".repeat(300), sources: [{ source_id: "s1" }] },
                { slug: "tonkaya-nadpis", updated_at: "2026-12-03T10:00:00Z", explanation_ru: "коротко", sources: [] },
              ]
            : [],
        error: null,
      };
    default:
      return { data: [], error: null };
  }
}

beforeEach(() => {
  state.respond = healthy;
  state.calls = [];
});

const byUrl = async () => new Map((await sitemap()).map((e) => [e.url, e]));

describe("sitemap.xml", () => {
  it("всё прочитано — предметы, лендинги с предметами и статьи на месте", async () => {
    const urls = [...(await byUrl()).keys()];
    expect(urls).toContain("https://reliqua.test/item/item-0");
    expect(urls).toContain("https://reliqua.test/category/farfor");
    expect(urls).toContain("https://reliqua.test/era/modern");
    expect(urls).toContain("https://reliqua.test/maker/kuznetsov");
    expect(urls).toContain("https://reliqua.test/journal/kak-otlichit");
  });

  it("лендинг без опубликованных предметов в sitemap не попадает; скрытый раздел с предметом — попадает", async () => {
    const urls = [...(await byUrl()).keys()];
    // Справочники sitemap не читает вовсе: лендинг попадает туда только через свои предметы.
    expect(state.calls.map(table)).not.toContain("categories");
    expect(state.calls.map(table)).not.toContain("eras");
    expect(state.calls.map(table)).not.toContain("makers");
    expect(urls.filter((u) => u.includes("/era/"))).toEqual(["https://reliqua.test/era/modern"]);
    expect(urls.filter((u) => u.includes("/maker/"))).toEqual(["https://reliqua.test/maker/kuznetsov"]);
    expect(select(state.calls.find((c) => kind(c) === "landings")!)).toContain("show_in_store");
    // Самовары скрыты (is_visible = false), но лендинг с предметом работает — и индексируется.
    expect(urls).toContain("https://reliqua.test/category/samovary");
  });

  it("счётчики лендингов — только по опубликованным предметам", async () => {
    await sitemap();
    const landings = state.calls.find((c) => kind(c) === "landings");
    expect(landings?.find(([n]) => n === "in")).toEqual(["in", "status", ["in_stock", "reserved", "sold"]]);
  });

  it("фото предмета: все ракурсы, абсолютные адреса /media на домене сайта, обложка первой", async () => {
    const map = await byUrl();
    const images = map.get("https://reliqua.test/item/item-0")?.images ?? [];
    expect(images).toHaveLength(7);
    expect(images[0]).toBe(`https://reliqua.test/media/w1200/items/${ID}/photo-0.webp`);
    expect(images).toEqual([0, 1, 2, 3, 4, 5, 6].map((n) => `https://reliqua.test/media/w1200/items/${ID}/photo-${n}.webp`));
    expect(map.get("https://reliqua.test/item/item-1")?.images).toEqual([
      `https://reliqua.test/media/w1200/items/${ID}/photo-0.webp`,
    ]);
    // Без фото — без пустого списка.
    expect(map.get("https://reliqua.test/item/item-2")?.images).toBeUndefined();
  });

  it("подборка видна только с двумя доступными предметами с фото", async () => {
    const rows = ["ispahan-lalique", "lalique-martinets"].map((slug) => ({
      slug, status: "in_stock", updated_at: "2026-12-01", images: IMAGES,
    }));
    state.respond = (c) => ({ data: kind(c) === "items" && rangeFrom(c) === 0 ? rows : [], error: null });
    const url = "https://reliqua.test/podborki/vazy-lalique";
    expect((await byUrl()).has(url)).toBe(true);
    rows[1].status = "reserved";
    expect((await byUrl()).has(url)).toBe(false);
    rows[1].status = "in_stock";
    rows[1].images = [];
    expect((await byUrl()).has(url)).toBe(false);
  });

  it("у предмета с двумя HEIC карта сайта содержит WebP обоих ракурсов", async () => {
    state.respond = (c) => {
      if (kind(c) !== "items" || rangeFrom(c) !== 0) return { data: [], error: null };
      const images = ["a.heic", "b.HEIC"].map((file, i) => ({
        storage_path: `items/${ID}/${file}`, sort_order: i, is_primary: i === 0,
      }));
      return { data: [{ slug: "test", updated_at: "2026-12-06T10:00:00Z", images }], error: null };
    };
    expect((await byUrl()).get("https://reliqua.test/item/test")?.images).toEqual([
      `https://reliqua.test/media/w1200/items/${ID}/a.heic/preview.webp`,
      `https://reliqua.test/media/w1200/items/${ID}/b.HEIC/preview.webp`,
    ]);
  });

  it("даты: статья — updated_at, иначе published_at; лендинг — самый свежий его предмет; статика — без даты", async () => {
    const map = await byUrl();
    expect(map.get("https://reliqua.test/journal/kak-otlichit")?.lastModified).toEqual(new Date("2026-11-02T10:00:00Z"));
    expect(map.get("https://reliqua.test/journal/bez-pravki")?.lastModified).toEqual(new Date("2026-10-03T10:00:00Z"));
    expect(map.get("https://reliqua.test/category/farfor")?.lastModified).toEqual(new Date("2026-12-05T10:00:00Z"));
    expect(map.get("https://reliqua.test/maker/kuznetsov")?.lastModified).toEqual(new Date("2026-12-01T10:00:00Z"));
    expect(map.get("https://reliqua.test/item/item-0")?.lastModified).toEqual(new Date("2026-12-06T10:00:00Z"));
    for (const path of ["/", "/catalog", "/brands", "/guarantees"]) {
      expect(map.get(`https://reliqua.test${path}`)).toBeDefined();
      expect(map.get(`https://reliqua.test${path}`)?.lastModified).toBeUndefined();
    }
  });

  it("справочник марок: хабы, страна, фабрика, индексируемая марка с фото и надпись; тонкой марки нет", async () => {
    const map = await byUrl();
    for (const path of ["/marki", "/marki/priznaki", "/marki/strana/germaniya", "/marki/meissen", "/marki/priznaki/bavaria"]) {
      expect(map.has(`https://reliqua.test${path}`), path).toBe(true);
    }
    const mark = map.get("https://reliqua.test/marki/meissen/mechi");
    expect(mark?.images).toEqual([`https://reliqua.test/media/w1200/marks/${ID}/mechi.webp`]);
    expect(map.has("https://reliqua.test/marki/meissen/tonkaya")).toBe(false);
    expect(map.has("https://reliqua.test/marki/priznaki/tonkaya-nadpis")).toBe(false);
  });

  it("больше одной страницы предметов — читается целиком", async () => {
    const urls = [...(await byUrl()).keys()].filter((u) => u.includes("/item/"));
    expect(urls).toHaveLength(1002);
    expect(urls).toContain("https://reliqua.test/item/item-1001");
  });

  it.each(["items", "landings", "journal_posts"])(
    "упал запрос %s — sitemap() отклоняется, а не отдаёт урезанный список",
    async (failing) => {
      state.respond = (c) =>
        kind(c) === failing ? { data: null, error: { code: "57014", message: "timeout" } } : healthy(c);
      await expect(sitemap()).rejects.toThrow();
    },
  );
});
