// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ItemCard } from "@/components/catalog/ItemCard";
import type { ItemListRow } from "@/types/database";

vi.mock("@/lib/supabase/storage", () => ({ imageUrl: () => "/test-card.jpg" }));

const item: ItemListRow = {
  id: "vase", slug: "vase", title_ru: "Ваза", subtitle_ru: null,
  price: null, currency: "RUB", price_on_request: true, status: "in_stock",
  category: null, era: null, maker: null, image: null,
};

describe("ширина фото в сетках витрины", () => {
  it.each([
    { grid: "catalog", width: 231 },
    { grid: "arrivals", width: 400 },
    { grid: undefined, width: 295 },
  ] as const)("сетка $grid при ширине экрана от 1280 px — $width px", ({ grid, width }) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(createElement(ItemCard, { item, grid }));
    const image = host.querySelector("img")!;
    expect(image.sizes).toContain(`(min-width: 80rem) ${width}px`);
    // У Next 16 отсутствие явного vw в sizes добавляет к каждой карточке пять мелких вариантов.
    expect(image.srcset.split(",")[0]).toMatch(/ 256w$/);
    expect(image.classList.contains("object-contain")).toBe(true);
  });
});
