import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className }, props.children as never),
}));

import { GuaranteesStrip } from "@/components/marketing/GuaranteesStrip";
import { FacetSidebar } from "@/components/catalog/FacetSidebar";

const levels = (html: string) => [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));

describe("порядок заголовков (E-21): блоки сразу под h1 — h2, а не h3", () => {
  it("GuaranteesStrip: заголовки гарантий — h2", () => {
    const html = renderToStaticMarkup(createElement(GuaranteesStrip));
    expect(levels(html).length).toBeGreaterThan(0);
    expect(new Set(levels(html))).toEqual(new Set([2]));
  });

  it("FacetSidebar: заголовки фасетов — h2", () => {
    const v = [{ slug: "a", name: "А", count: 1 }];
    const html = renderToStaticMarkup(
      createElement(FacetSidebar, {
        facets: { categories: v, eras: v, makers: v, materials: v, price: null },
        params: {},
        total: 1,
      }),
    );
    expect(levels(html)).toEqual([2, 2, 2, 2]);
  });

  it.each(["catalog/page.tsx", "category/[slug]/page.tsx", "era/[slug]/page.tsx"])(
    "%s: над сеткой карточек (h3) — скрытый h2 «Предметы»",
    (file) => {
      const src = readFileSync(path.join(process.cwd(), "app/(storefront)", file), "utf8");
      expect(src).toMatch(/<h2 className="sr-only">Предметы<\/h2>/);
      expect(src.indexOf('<h2 className="sr-only">Предметы</h2>')).toBeLessThan(src.indexOf("<ItemCard"));
    },
  );
});
