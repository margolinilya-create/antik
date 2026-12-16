// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { ItemImage, ItemListRow } from "@/types/database";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Reply = { data: unknown; error: unknown };
type Request = { filters: Record<string, readonly string[]>; signal?: AbortSignal };
const db = vi.hoisted(() => ({ replies: [] as Reply[], requests: [] as Request[] }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => {
      const request: Request = { filters: {} };
      db.requests.push(request);
      const chain = {
        select: () => chain,
        in: (key: string, value: readonly string[]) => { request.filters[key] = value; return chain; },
        abortSignal: (signal: AbortSignal) => { request.signal = signal; return chain; },
        then: (resolve: (reply: Reply) => unknown, reject: (error: unknown) => unknown) =>
          Promise.resolve(db.replies.shift() ?? { data: [], error: null }).then(resolve, reject),
      };
      return chain;
    },
  }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => createElement("a", { href }, children),
}));
vi.mock("@/components/catalog/ItemCard", () => ({
  ItemCard: ({ item }: { item: ItemListRow }) => createElement("a", { href: `/item/${item.slug}` }, `${item.title_ru}: ${item.status}: ${item.price}`),
}));

import { refreshFavorites } from "@/lib/favorites/refresh";
import { useFavorites } from "@/lib/favorites/store";
import { FavoritesView } from "@/app/(storefront)/favorites/FavoritesView";

const image = (storage_path: string, is_primary = false): ItemImage => ({
  storage_path, is_primary, sort_order: 0, alt_ru: null, width: 640, height: 640, blurhash: null,
});
const item = (slug: string, extra: Partial<ItemListRow> = {}): ItemListRow => ({
  id: slug, slug, title_ru: `Предмет ${slug}`, subtitle_ru: null, price: 100, currency: "RUB",
  price_on_request: false, status: "in_stock", category: null, era: null, maker: null, image: image("old.jpg"), ...extra,
});
const row = (value: ItemListRow, images: ItemImage[] = []) => ({
  ...value, category: { name_ru: "Стекло" }, era: null, maker: [{ name_ru: "Lalique" }], images,
});

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  db.replies.length = 0;
  db.requests.length = 0;
  localStorage.clear();
  useFavorites.setState({ items: [], missingSlugs: [] });
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("избранное: актуальные публичные данные вместо старого снимка", () => {
  it("не отправляет запрос при отмене во время загрузки клиента", async () => {
    const controller = new AbortController();
    const pending = refreshFavorites(["vase"], controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(db.requests).toHaveLength(0);
  });

  it.each([false, true])("обновляет статус и главное фото; price_on_request=%s скрывает цену в кеше", async (priceOnRequest) => {
    const old = item("vase");
    useFavorites.setState({ items: [old] });
    db.replies.push({ data: [row(item("vase", { price: 250, price_on_request: priceOnRequest, status: "sold" }), [image("detail.jpg"), image("primary.jpg", true)])], error: null });
    const fresh = await refreshFavorites(["vase"]);
    useFavorites.getState().applyRefresh(["vase"], fresh);
    expect(useFavorites.getState().items[0]).toMatchObject({
      status: "sold", price: priceOnRequest ? null : 250, image: { storage_path: "primary.jpg" }, category: "Стекло", maker: "Lalique",
    });
    expect(db.requests[0].filters.status).toEqual(["in_stock", "reserved", "sold"]);
  });

  it("ошибка второго пакета не выдаёт частичный результат и не меняет сохранённые предметы", async () => {
    const old = item("vase-0");
    useFavorites.setState({ items: [old] });
    const slugs = Array.from({ length: 26 }, (_, i) => `vase-${i}`);
    db.replies.push({ data: [row(item("vase-0", { price: 250 }))], error: null }, { data: null, error: { message: "unavailable" } });
    await expect(refreshFavorites(slugs)).rejects.toThrow("favorites.refresh");
    expect(db.requests.map((request) => request.filters.slug.length)).toEqual([25, 1]);
    expect(useFavorites.getState().items).toEqual([old]);
  });

  it("поздний ответ не возвращает удалённый предмет и не стирает добавленный во время запроса", () => {
    const a = item("a"), b = item("b"), added = item("added");
    useFavorites.setState({ items: [a, b] });
    const checked = ["a", "b"];
    useFavorites.getState().remove("a");
    useFavorites.getState().toggle(added);
    useFavorites.getState().applyRefresh(checked, { items: [item("a", { price: 900 }), item("b", { price: 200 })], missingSlugs: [] });
    expect(useFavorites.getState().items.map((value) => value.slug)).toEqual(["added", "b"]);
    expect(useFavorites.getState().items[0]).toEqual(added);
    expect(useFavorites.getState().items[1].price).toBe(200);
  });

  it("ошибка обновления оставляет кеш и даёт повторить запрос", async () => {
    useFavorites.setState({ items: [item("vase")] });
    db.replies.push({ data: null, error: { message: "offline" } }, { data: [row(item("vase", { price: 300, status: "reserved" }))], error: null });
    await act(async () => root.render(createElement(FavoritesView)));
    expect(host.textContent).toContain("Не удалось обновить сведения. Показаны сохранённые данные.");
    expect(host.querySelector('a[href="/item/vase"]')?.textContent).toContain("in_stock: 100");
    const retry = [...host.querySelectorAll("button")].find((button) => button.textContent === "Повторить")!;
    await act(async () => retry.click());
    expect(host.textContent).not.toContain("Не удалось обновить сведения");
    expect(host.querySelector('a[href="/item/vase"]')?.textContent).toContain("reserved: 300");
  });

  it("неопубликованный предмет остаётся закладкой без битой ссылки и удаляется по кнопке", async () => {
    useFavorites.setState({ items: [item("hidden")] });
    db.replies.push({ data: [], error: null });
    await act(async () => root.render(createElement(FavoritesView)));
    expect(host.textContent).toContain("Предмет больше не опубликован");
    expect(host.querySelector('a[href="/item/hidden"]')).toBeNull();
    expect(useFavorites.getState().missingSlugs).toEqual(["hidden"]);
    const remove = host.querySelector<HTMLButtonElement>('button[aria-label="Удалить из избранного: Предмет hidden"]')!;
    await act(async () => remove.click());
    expect(useFavorites.getState().items).toEqual([]);
    expect(host.textContent).toContain("В избранном пока пусто");
  });
});
