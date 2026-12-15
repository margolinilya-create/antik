import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: { siteUrl: "https://reliqua.ru" } }));
vi.mock("@/lib/ratelimit", () => ({ leadRateLimited: async () => false }));
const notifyNewInquiry = vi.hoisted(() => vi.fn());
vi.mock("@/lib/notify", () => ({ notifyNewInquiry }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
const insertWithAttribution = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock("@/lib/attribution-server", () => ({ readAttribution: async () => null, insertWithAttribution }));

const items = vi.hoisted(() => ({ rows: [] as unknown[], error: null as unknown }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({ select: () => ({ in: async () => ({ data: items.error ? null : items.rows, error: items.error }) }) }),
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

beforeEach(() => {
  insertWithAttribution.mockClear();
  notifyNewInquiry.mockClear();
  logError.mockClear();
  items.error = null;
});

describe("заявка из корзины", () => {
  it("снимок несёт item_id предмета из БД — по нему админка ставит резерв", async () => {
    items.rows = [
      { id: "71000000-0000-4000-8000-000000000001", slug: "vaza", title_ru: "Ваза", currency: "RUB", price: null, price_on_request: true, status: "in_stock" },
    ];
    expect(await submitCartInquiry({}, form(["vaza"]))).toEqual({ ok: true });
    const calls = insertWithAttribution.mock.calls as unknown as [unknown, { items_snapshot: unknown }][];
    expect(calls[0][1].items_snapshot).toEqual([
      { item_id: "71000000-0000-4000-8000-000000000001", slug: "vaza", title: "Ваза", currency: "RUB", price: null },
    ]);
  });

  it("сохраняет валюты на момент обращения и не суммирует разные валюты", async () => {
    items.rows = ["USD", "EUR"].map((currency) => ({
      id: currency, slug: currency, currency, title_ru: "Ваза", price: 200, price_on_request: false, status: "in_stock",
    }));
    expect(await submitCartInquiry({}, form(["USD", "EUR"]))).toEqual({ ok: true });
    const calls = insertWithAttribution.mock.calls as unknown as [unknown, unknown][];
    expect(calls[0][1]).toMatchObject({ total_estimate: null, items_snapshot: [{ currency: "USD" }, { currency: "EUR" }] });
  });

  it("сбой БД при поиске предметов — не «недоступны»: текст повтора, без вставки и уведомления, в журнале scope и code", async () => {
    items.error = { code: "57014", message: "canceling statement", details: "Тест +70000000000" };
    expect(await submitCartInquiry({}, form(["vaza"]))).toEqual({
      error: "Не удалось отправить заявку. Попробуйте ещё раз чуть позже.",
      values: expect.any(Object),
    });
    expect(insertWithAttribution).not.toHaveBeenCalled();
    expect(notifyNewInquiry).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "submitCartInquiry", code: "57014" });
    expect(JSON.stringify(logError.mock.calls)).not.toMatch(/Тест|70000000000|vaza/);
  });

  it("удачный поиск без строк — прежний текст «Выбранные предметы недоступны.»", async () => {
    items.rows = [];
    expect(await submitCartInquiry({}, form(["vaza"]))).toEqual({ error: "Выбранные предметы недоступны.", values: expect.any(Object) });
    expect(logError).not.toHaveBeenCalled();
  });
});
