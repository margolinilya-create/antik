import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: { siteUrl: "https://reliqua.ru" } }));
vi.mock("@/lib/ratelimit", () => ({ leadRateLimited: async () => false }));
const notifyNewInquiry = vi.hoisted(() => vi.fn());
vi.mock("@/lib/notify", () => ({ notifyNewInquiry }));
const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
const insertWithAttribution = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));
vi.mock("@/lib/attribution-server", () => ({ readAttribution: async () => null, insertWithAttribution }));

const items = vi.hoisted(() => ({ rows: [] as unknown[], error: null as unknown }));
const lookup = vi.hoisted(() => vi.fn(async () => ({ data: items.error ? null : items.rows, error: items.error })));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({ select: () => ({ in: lookup }) }),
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
  lookup.mockClear();
  insertWithAttribution.mockClear();
  notifyNewInquiry.mockClear();
  logError.mockClear();
  items.rows = [];
  items.error = null;
});

describe("заявка из корзины", () => {
  it("50 разных предметов принимаются целиком, повтор не занимает место", async () => {
    const slugs = Array.from({ length: 50 }, (_, i) => `vaza-${i}`);
    items.rows = slugs.map((slug) => ({
      id: slug, slug, title_ru: "Ваза", currency: "RUB", price: null, price_on_request: true, status: "in_stock",
    }));
    expect(await submitCartInquiry({}, form([slugs[0], ...slugs]))).toEqual({ ok: true });
    expect(lookup).toHaveBeenCalledExactlyOnceWith("slug", slugs);
    expect(insertWithAttribution).toHaveBeenCalledTimes(1);
    expect(insertWithAttribution.mock.calls[0][1].items_snapshot).toHaveLength(50);
    expect(notifyNewInquiry).toHaveBeenCalledExactlyOnceWith("reserve");
  });

  it("51 предмет — ошибка с сохранением ввода до обращения к БД, без частичной заявки", async () => {
    const fd = form(Array.from({ length: 51 }, (_, i) => `vaza-${i}`));
    const result = await submitCartInquiry({}, fd);
    expect(result.ok).toBeFalsy();
    expect(result.error).toContain("50");
    expect(result.values).toMatchObject({ customer_name: "Тест", phone: "+70000000000", consent: true });
    expect(lookup).not.toHaveBeenCalled();
    expect(insertWithAttribution).not.toHaveBeenCalled();
    expect(notifyNewInquiry).not.toHaveBeenCalled();
  });

  it("снимок несёт item_id предмета из БД — по нему админка ставит резерв", async () => {
    items.rows = [
      { id: "71000000-0000-4000-8000-000000000001", slug: "vaza", title_ru: "Ваза", currency: "RUB", price: null, price_on_request: true, status: "in_stock" },
    ];
    // Устаревший slug отсутствует в ответе БД. Цену и заголовок из старой формы не используем.
    const fd = form([]);
    fd.set("snapshot", JSON.stringify([{ slug: "old" }, { slug: "vaza", price: 99, title: "Старая подпись" }]));
    expect(await submitCartInquiry({}, fd)).toEqual({ ok: true });
    expect(insertWithAttribution.mock.calls[0][1].items_snapshot).toEqual([
      { item_id: "71000000-0000-4000-8000-000000000001", slug: "vaza", title: "Ваза", currency: "RUB", price: null },
    ]);
  });

  it("сохраняет валюты на момент обращения и не суммирует разные валюты", async () => {
    items.rows = ["USD", "EUR"].map((currency) => ({
      id: currency, slug: currency, currency, title_ru: "Ваза", price: 200, price_on_request: false, status: "in_stock",
    }));
    expect(await submitCartInquiry({}, form(["USD", "EUR"]))).toEqual({ ok: true });
    expect(insertWithAttribution.mock.calls[0][1]).toMatchObject({ total_estimate: null, items_snapshot: [{ currency: "USD" }, { currency: "EUR" }] });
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
