import { beforeEach, describe, expect, it, vi } from "vitest";

/** sitemap.xml идёт через настоящие запросы витрины; мок — только клиент Supabase. */
type Call = [string, ...unknown[]];
type Res = { data: unknown; error: unknown };

const state = vi.hoisted(() => ({
  respond: (() => ({ data: [], error: null })) as (chain: Call[]) => Res,
}));

vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: { siteUrl: "https://reliqua.test" } }));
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
  return { createStaticClient: () => ({ from: (t: string) => chain([["from", t]]) }) };
});

import sitemap from "@/app/sitemap";

const table = (c: Call[]) => c[0][1] as string;
const rangeFrom = (c: Call[]) => (c.find(([n]) => n === "range")?.[1] as number | undefined) ?? 0;

/** Ответ «БД жива»: по одной записи в каждой таблице, у предметов — две страницы; дальше пусто. */
function healthy(c: Call[]): Res {
  switch (table(c)) {
    case "items": {
      const from = rangeFrom(c);
      // Как настоящий сервер: строки кончаются — страница пустая (пейджер читает до пустой).
      const n = from === 0 ? 1000 : from === 1000 ? 2 : 0;
      return { data: Array.from({ length: n }, (_, i) => ({ slug: `item-${from + i}`, updated_at: "2026-12-06T10:00:00Z" })), error: null };
    }
    case "categories":
      return { data: rangeFrom(c) === 0 ? [{ slug: "farfor" }] : [], error: null };
    case "eras":
      return { data: rangeFrom(c) === 0 ? [{ slug: "modern" }] : [], error: null };
    case "makers":
      return { data: rangeFrom(c) === 0 ? [{ slug: "kuznetsov" }] : [], error: null };
    case "journal_posts":
      return { data: rangeFrom(c) === 0 ? [{ slug: "kak-otlichit" }] : [], error: null };
    default:
      return { data: [], error: null };
  }
}

beforeEach(() => {
  state.respond = healthy;
});

describe("sitemap.xml", () => {
  it("всё прочитано — предметы, лендинги, бренды и статьи на месте", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain("https://reliqua.test/item/item-0");
    expect(urls).toContain("https://reliqua.test/category/farfor");
    expect(urls).toContain("https://reliqua.test/era/modern");
    expect(urls).toContain("https://reliqua.test/maker/kuznetsov");
    expect(urls).toContain("https://reliqua.test/journal/kak-otlichit");
  });

  it("больше одной страницы предметов — читается целиком", async () => {
    const urls = (await sitemap()).map((e) => e.url).filter((u) => u.includes("/item/"));
    expect(urls).toHaveLength(1002);
    expect(urls).toContain("https://reliqua.test/item/item-1001");
  });

  it.each(["items", "categories", "eras", "makers", "journal_posts"])(
    "упал запрос к %s — sitemap() отклоняется, а не отдаёт урезанный список",
    async (failing) => {
      state.respond = (c) =>
        table(c) === failing ? { data: null, error: { code: "57014", message: "timeout" } } : healthy(c);
      await expect(sitemap()).rejects.toThrow();
    },
  );
});
