// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useCart, type CartItem } from "@/lib/cart/store";
import { useFavorites } from "@/lib/favorites/store";
import { cartEstimate } from "@/lib/cart/estimate";
import { RecentlyViewed } from "@/components/item/RecentlyViewed";
import type { ItemListRow } from "@/types/database";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));

const cartItem: CartItem = {
  slug: "vaza",
  title: "Ваза",
  price: null,
  currency: "RUB",
  price_on_request: true,
  image: null,
};

const row = (slug: string): ItemListRow => ({
  id: `id-${slug}`,
  slug,
  title_ru: `Предмет ${slug}`,
  subtitle_ru: null,
  price: null,
  currency: "RUB",
  price_on_request: true,
  status: "in_stock",
  category: null,
  era: null,
  maker: null,
  image: null,
});

beforeEach(() => {
  localStorage.clear();
  useCart.setState({ items: [] });
  useFavorites.setState({ items: [] });
});
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("корзина: сумма (B-03, A-02)", () => {
  it("все предметы «по запросу» — суммы нет вовсе (ни «0 ₽», ни «Ориентировочно»)", () => {
    expect(cartEstimate([cartItem, { ...cartItem, slug: "b" }])).toBeNull();
    expect(cartEstimate([])).toBeNull();
    // Цена без «по запросу», но пустая — тоже не цена.
    expect(cartEstimate([{ ...cartItem, price_on_request: false, price: null }])).toBeNull();
  });

  it("если цена всё же есть — сумма только по предметам с ценой", () => {
    expect(
      cartEstimate([cartItem, { ...cartItem, slug: "c", price_on_request: false, price: 72000 }]),
    ).toEqual({ total: 72000, currency: "RUB", partial: true });
    expect(cartEstimate([{ ...cartItem, price_on_request: false, price: 100 }])).toEqual({
      total: 100,
      currency: "RUB",
      partial: false,
    });
  });
});

describe("корзина и избранное переживают испорченное хранилище (D7)", () => {
  it.each([
    ["корзина", "antik-cart", () => useCart],
    ["избранное", "antik-favorites", () => useFavorites],
  ] as const)("%s: items не массив — пусто, без падения", async (_n, key, store) => {
    localStorage.setItem(key, JSON.stringify({ state: { items: {} }, version: 0 }));
    await store().persist.rehydrate();
    expect(store().getState().items).toEqual([]);
    expect(() => store().getState().has("x")).not.toThrow();
  });

  it.each([
    ["корзина", "antik-cart", () => useCart],
    ["избранное", "antik-favorites", () => useFavorites],
  ] as const)("%s: битые записи отбрасываются, целые остаются", async (_n, key, store) => {
    const good = key === "antik-cart" ? cartItem : row("vaza");
    localStorage.setItem(
      key,
      JSON.stringify({ state: { items: [good, null, 5, "x", { slug: 7 }, { title: "без slug" }] }, version: 0 }),
    );
    await store().persist.rehydrate();
    expect(store().getState().items).toEqual([good]);
  });

  it.each([
    ["корзина", "antik-cart", () => useCart],
    ["избранное", "antik-favorites", () => useFavorites],
  ] as const)("%s: не JSON и state не объект — пусто", async (_n, key, store) => {
    for (const raw of ["{не json", JSON.stringify({ state: 5 }), JSON.stringify([1, 2])]) {
      localStorage.setItem(key, raw);
      await store().persist.rehydrate();
      expect(store().getState().items, raw).toEqual([]);
    }
  });

  it("хранилище переполнено или запрещено — добавление работает в памяти, без исключения", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(() => useCart.getState().add(cartItem)).not.toThrow();
    expect(useCart.getState().has("vaza")).toBe(true);
    expect(() => useFavorites.getState().toggle(row("vaza"))).not.toThrow();
    expect(useFavorites.getState().has("vaza")).toBe(true);
  });

  it("чтение хранилища бросает — корзина пуста, без исключения", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    await expect(useCart.persist.rehydrate()).resolves.not.toThrow();
    expect(useCart.getState().items).toEqual([]);
  });
});

describe("«Вы недавно смотрели» не роняет карточку предмета (D6)", () => {
  let root: Root;
  let host: HTMLDivElement;
  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it.each([
    ["объект вместо списка", JSON.stringify({ a: 1 })],
    ["не JSON", "{не json"],
    ["мусор в списке", JSON.stringify([null, 5, "x", { slug: 1 }, { title_ru: "без slug" }])],
  ])("%s — блока нет, страница цела, запись текущего предмета идёт", (_n, raw) => {
    localStorage.setItem("antik-recent", raw);
    expect(() => act(() => root.render(createElement(RecentlyViewed, { current: row("tekushchiy") })))).not.toThrow();
    expect(host.textContent).not.toContain("Вы недавно смотрели");
    expect(JSON.parse(localStorage.getItem("antik-recent")!)).toEqual([row("tekushchiy")]);
  });

  it("целые записи показываются, битые отбрасываются", () => {
    localStorage.setItem("antik-recent", JSON.stringify([row("a"), null, { slug: 3 }, row("b")]));
    act(() => root.render(createElement(RecentlyViewed, { current: row("tekushchiy") })));
    expect(host.textContent).toContain("Предмет a");
    expect(host.textContent).toContain("Предмет b");
  });

  it("запись в хранилище бросает (квота) — без исключения, блок показан", () => {
    localStorage.setItem("antik-recent", JSON.stringify([row("a")]));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(() => act(() => root.render(createElement(RecentlyViewed, { current: row("tekushchiy") })))).not.toThrow();
    expect(host.textContent).toContain("Предмет a");
  });
});
