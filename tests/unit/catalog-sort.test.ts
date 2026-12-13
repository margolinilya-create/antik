// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import type { Facets } from "@/types/database";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const h = vi.hoisted(() => ({ push: vi.fn(), search: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push }) }));
vi.mock("@/lib/queries/items", () => ({ searchCatalog: h.search }));
vi.mock("@/components/catalog/ItemCard", () => ({
  ItemCard: ({ item }: { item: { slug: string } }) => createElement("a", { href: `/item/${item.slug}` }, item.slug),
}));
vi.mock("@/components/catalog/FacetSidebar", () => ({ FacetSidebar: () => null }));
vi.mock("@/components/catalog/CatalogFiltersBar", () => ({ CatalogFiltersBar: () => null }));
vi.mock("@/components/seo/Breadcrumbs", () => ({ Breadcrumbs: () => null }));
vi.mock("@/components/seo/JsonLd", () => ({ JsonLd: () => null }));
vi.mock("@/lib/seo/jsonld", () => ({ buildItemListJsonLd: () => ({}) }));
vi.mock("@/components/ui/Pagination", () => ({ Pagination: () => null }));

import { SortSelect } from "@/components/catalog/SortSelect";
import CatalogPage from "@/app/(storefront)/catalog/page";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  h.push.mockReset();
  h.search.mockReset();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const result = (slug: string, price: Facets["price"] = null) => ({
  items: [{ id: slug, slug }], total: 50,
  facets: { categories: [], eras: [], makers: [], materials: [], price },
});

describe("сортировка доступна только для реальных вариантов выбора", () => {
  it("без публичных цен и поискового запроса остаётся подпись «Сначала новые»", () => {
    act(() => root.render(createElement(SortSelect, { current: "price_asc", params: {}, hasPublicPrices: false })));
    expect(host.querySelector("select")).toBeNull();
    expect(host.textContent).toBe("Сначала новые");
  });

  it("поисковый запрос оставляет соответствие без сортировки по скрытой цене; смена сбрасывает страницу", () => {
    act(() => root.render(createElement(SortSelect, {
      current: "newest", params: { q: "ваза", category: "steklo", page: "3" }, hasPublicPrices: false,
    })));
    const select = host.querySelector("select")!;
    expect([...select.options].map((option) => option.value)).toEqual(["newest", "relevance"]);
    act(() => {
      select.value = "relevance";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const url = new URL(h.push.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("q")).toBe("ваза");
    expect(url.searchParams.get("category")).toBe("steklo");
    expect(url.searchParams.get("sort")).toBe("relevance");
    expect(url.searchParams.has("page")).toBe(false);
  });
});

describe("страница каталога согласует выдачу с доступной сортировкой", () => {
  it.each(["price_asc", "price_desc"])("%s без публичных цен: повторяет запрос с newest и показывает его результат", async (sort) => {
    h.search.mockResolvedValueOnce(result("old-order")).mockResolvedValueOnce(result("new-order"));
    host.innerHTML = renderToStaticMarkup(await CatalogPage({ searchParams: Promise.resolve({ q: "ваза", category: "steklo", sort, page: "2" }) }));
    expect(h.search).toHaveBeenCalledTimes(2);
    const first = JSON.parse(h.search.mock.calls[0][0]);
    const second = JSON.parse(h.search.mock.calls[1][0]);
    expect(first).toMatchObject({ q: "ваза", category: "steklo", sort, offset: 24 });
    expect(second).toEqual({ ...first, sort: "newest" });
    expect(host.querySelector('a[href="/item/new-order"]')).not.toBeNull();
    expect(host.querySelector('a[href="/item/old-order"]')).toBeNull();
    expect(host.querySelector("select")?.value).toBe("newest");
  });

  it("при публичных ценах сохраняет запрос и выбранную ценовую сортировку", async () => {
    h.search.mockResolvedValue(result("priced", { min: 100, max: 300 }));
    host.innerHTML = renderToStaticMarkup(await CatalogPage({ searchParams: Promise.resolve({ sort: "price_asc" }) }));
    expect(h.search).toHaveBeenCalledTimes(1);
    expect(host.querySelector("select")?.value).toBe("price_asc");
    expect(host.querySelector('option[value="price_desc"]')).not.toBeNull();
    expect(host.querySelector('option[value="relevance"]')).toBeNull();
  });

  it.each(["relevance", "unknown"])("sort=%s без q не отправляется как неподдерживаемый порядок", async (sort) => {
    h.search.mockResolvedValue(result("newest"));
    await CatalogPage({ searchParams: Promise.resolve({ sort }) });
    expect(h.search).toHaveBeenCalledTimes(1);
    expect(JSON.parse(h.search.mock.calls[0][0]).sort).toBe("newest");
  });
});
