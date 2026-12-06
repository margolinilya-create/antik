import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { countPages, pageHref, pageRange, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";

describe("parsePage", () => {
  it.each([
    [undefined, 1],
    ["", 1],
    ["0", 1],
    ["-3", 1],
    ["2.5", 1],
    ["abc", 1],
    ["7", 7],
    [["3", "9"], 3],
    ["999999", 10000],
  ] as const)("%j → %i", (raw, page) => {
    expect(parsePage(raw as string | string[] | undefined)).toBe(page);
  });
});

describe("pageRange / countPages", () => {
  it("границы для .range() включительно", () => {
    expect(pageRange(1, 50)).toEqual({ from: 0, to: 49 });
    expect(pageRange(3, 30)).toEqual({ from: 60, to: 89 });
  });
  it("страниц минимум одна", () => {
    expect(countPages(0, 50)).toBe(1);
    expect(countPages(50, 50)).toBe(1);
    expect(countPages(51, 50)).toBe(2);
  });
});

describe("pageHref", () => {
  it("сохраняет фильтры, выкидывает пустые и старую страницу", () => {
    expect(pageHref("/admin/inquiries", { status: "new", type: "", page: "4" }, 2)).toBe(
      "/admin/inquiries?status=new&page=2",
    );
  });
  it("первая страница — без ?page", () => {
    expect(pageHref("/catalog", { sort: "newest" }, 1)).toBe("/catalog?sort=newest");
    expect(pageHref("/catalog", {}, 1)).toBe("/catalog");
  });
});

describe("<Pagination>", () => {
  const html = (tone: "storefront" | "admin", page: number) =>
    renderToStaticMarkup(
      createElement(Pagination, { page, totalPages: 3, basePath: "/catalog", params: { era: "xix" }, tone }),
    );

  it("витрина: разметка каталога, ссылки назад и вперёд", () => {
    const out = html("storefront", 2);
    expect(out).toContain('<nav aria-label="Страницы" class="mt-8 flex items-center justify-center gap-2 text-sm">');
    expect(out).toContain('href="/catalog?era=xix"');
    expect(out).toContain('href="/catalog?era=xix&amp;page=3"');
    expect(out).toContain("Страница 2 из 3");
  });

  it("на первой странице нет «Назад», на последней нет «Вперёд»", () => {
    expect(html("admin", 1)).not.toContain("← Назад");
    expect(html("admin", 3)).not.toContain("Вперёд →");
  });

  it("одна страница — ничего", () => {
    const out = renderToStaticMarkup(
      createElement(Pagination, { page: 1, totalPages: 1, basePath: "/admin/items" }),
    );
    expect(out).toBe("");
  });
});
