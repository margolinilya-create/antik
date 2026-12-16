// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ItemDetail, ItemImage, ItemListRow } from "@/types/database";

const queries = vi.hoisted(() => ({ items: vi.fn(), featured: vi.fn() }));
vi.mock("@/lib/queries/showcase", () => ({
  showcaseCovers: async () => [{ category_slug: null, item_slug: featuredSlug, caption_ru: "Подпись" }],
}));
vi.mock("@/lib/queries/items", () => ({ searchItems: queries.items, getItemBySlug: queries.featured }));
vi.mock("@/lib/queries/content", () => ({ listTestimonials: async () => [], listFeaturedJournalPosts: async () => [] }));
vi.mock("@/lib/queries/taxonomy", () => ({ listVisibleCategories: async () => [] }));
vi.mock("@/lib/queries/makers", () => ({ listBrands: async () => [] }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => createElement("a", { href, ...props }, children),
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/components/catalog/ItemCard", () => ({
  ItemCard: ({ item }: { item: ItemListRow }) => createElement("a", { href: `/item/${item.slug}` }, item.title_ru),
}));
vi.mock("@/components/marketing/Newsletter", () => ({ Newsletter: () => null }));

import HomePage from "@/app/(storefront)/page";

const featuredSlug = "marguerites-lalique";
const photo: ItemImage = { storage_path: "items/featured.jpg", alt_ru: null, width: 800, height: 1000, blurhash: null };
const candidate = (overrides: Partial<ItemDetail> = {}): ItemDetail => ({
  id: "curated-item", slug: featuredSlug, title_ru: "«Marguerites»", subtitle_ru: null,
  description_ru: null, condition: null, condition_note_ru: null, provenance_ru: null,
  year_made_text: null, year_made_from: 1941, year_made_to: 1941,
  length_mm: null, height_mm: 240, width_mm: null, depth_mm: null, diameter_mm: 200, weight_g: null,
  price: null, currency: "RUB", price_on_request: true, status: "in_stock",
  seo_title: null, seo_description: null, updated_at: "2026-01-01T00:00:00Z",
  category: null, era: null, maker: null, materials: [], techniques: [], images: [photo],
  ...overrides,
});
const arrival = (slug: string): ItemListRow => ({
  id: slug, slug, title_ru: slug, subtitle_ru: null,
  price: null, currency: "RUB", price_on_request: true, status: "in_stock",
  category: null, era: null, maker: null, image: photo,
});
const arrivalSlugs = ["arrival-0", featuredSlug, "arrival-2", "arrival-3", "arrival-4", "arrival-5", "arrival-6", "arrival-7"];

beforeEach(() => {
  queries.items.mockReset().mockResolvedValue({ items: arrivalSlugs.map(arrival), total: 8 });
  queries.featured.mockReset().mockResolvedValue(candidate());
});

async function render() {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(await HomePage());
  const arrivals = [...host.querySelectorAll("section")].find((section) => section.querySelector("h2")?.textContent?.trim() === "Новые поступления")!;
  return {
    featured: host.querySelector('section[aria-labelledby="featured-title"]'),
    arrivals: [...arrivals.querySelectorAll<HTMLAnchorElement>('a[href^="/item/"]')].map((link) => link.getAttribute("href")),
  };
}

describe("главная: осознанный выбор предмета в фокусе", () => {
  it("показывает доступный предмет с фото и исключает его из шести новинок", async () => {
    const { featured, arrivals } = await render();
    expect(queries.featured).toHaveBeenCalledWith(featuredSlug);
    expect(featured?.querySelector("h1")?.textContent).toBe("Чаша «Marguerites»");
    const action = [...featured!.querySelectorAll<HTMLAnchorElement>("a")].find((link) => link.textContent?.includes("Рассмотреть предмет"));
    expect(action?.getAttribute("href")).toBe(`/item/${featuredSlug}`);
    expect(arrivals).toEqual(arrivalSlugs.filter((slug) => slug !== featuredSlug).slice(0, 6).map((slug) => `/item/${slug}`));
  });

  it("не объявляет каталог пустым, когда на витрине один предмет", async () => {
    queries.items.mockResolvedValue({ items: [arrival(featuredSlug)], total: 1 });
    const markup = renderToStaticMarkup(await HomePage());
    expect(markup).toContain("Подпись");
    expect(markup).not.toContain("Каталог пока пуст");
    expect(markup).not.toContain("catalog-arrivals");
  });

  it.each([
    ["отсутствует", null],
    ["зарезервирован", candidate({ status: "reserved" })],
    ["не имеет фото", candidate({ images: [] })],
  ])("скрывает фокус, если выбранный предмет %s, и сохраняет шесть новинок", async (_label, value) => {
    queries.featured.mockResolvedValue(value);
    const { featured, arrivals } = await render();
    expect(featured).toBeNull();
    expect(arrivals).toEqual(arrivalSlugs.slice(0, 6).map((slug) => `/item/${slug}`));
  });
});
