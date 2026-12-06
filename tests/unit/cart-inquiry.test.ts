import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: { siteUrl: "https://reliqua.ru" } }));
vi.mock("@/lib/ratelimit", () => ({ leadRateLimited: async () => false }));
vi.mock("@/lib/notify", () => ({ notifyNewInquiry: vi.fn() }));
const insertWithAttribution = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock("@/lib/attribution-server", () => ({ readAttribution: async () => null, insertWithAttribution }));

const items = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({ select: () => ({ in: async () => ({ data: items.rows, error: null }) }) }),
  }),
}));

import { submitCartInquiry } from "@/app/(storefront)/cart/actions";

function form(slugs: string[]) {
  const fd = new FormData();
  fd.set("customer_name", "Тест");
  fd.set("phone", "+70000000000");
  fd.set("consent", "1");
  fd.set("snapshot", JSON.stringify(slugs.map((slug) => ({ slug }))));
  return fd;
}

beforeEach(() => insertWithAttribution.mockClear());

describe("заявка из корзины", () => {
  it("снимок несёт item_id предмета из БД — по нему админка ставит резерв", async () => {
    items.rows = [
      { id: "71000000-0000-4000-8000-000000000001", slug: "vaza", title_ru: "Ваза", price: null, price_on_request: true, status: "in_stock" },
    ];
    expect(await submitCartInquiry({}, form(["vaza"]))).toEqual({ ok: true });
    const calls = insertWithAttribution.mock.calls as unknown as [unknown, { items_snapshot: unknown }][];
    expect(calls[0][1].items_snapshot).toEqual([
      { item_id: "71000000-0000-4000-8000-000000000001", slug: "vaza", title: "Ваза", price: null },
    ]);
  });
});
