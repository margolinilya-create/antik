// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SIGNATURES_PATH } from "@/lib/knowledge/signatures";
import { publishedSignatures } from "@/lib/knowledge/signature-index";
import { samples } from "../fixtures/signatures";
import Page, { generateMetadata } from "@/app/(storefront)/collectors/signatures/page";
import CollectorsPage from "@/app/(storefront)/collectors/page";
import SearchPage from "@/app/(storefront)/search/page";
import sitemap from "@/app/sitemap";

vi.mock("@/lib/env", () => ({ env: { siteUrl: "https://gallery.test" }, isSupabaseConfigured: false }));
vi.mock("@/lib/knowledge/signature-index", () => ({ publishedSignatures: [] }));
vi.mock("@/lib/seo/meta", () => ({ pageMeta: (args: unknown) => args }));

const props = (params = {}) => ({ searchParams: Promise.resolve(params) });
const search = () => SearchPage(props({ q: "A. B.", scope: "knowledge" })).then(renderToStaticMarkup);

describe("подписи на витрине", () => {
  it("пустой справочник закрыт, упоминаний нет в навигации, поиске и карте", async () => {
    await expect(Page(props())).rejects.toThrow("404");
    expect(renderToStaticMarkup(await CollectorsPage())).not.toContain(SIGNATURES_PATH);
    expect(await search()).toContain("Ничего не найдено");
    expect((await sitemap()).some((s) => s.url.includes(SIGNATURES_PATH))).toBe(false);
  });

  it("поиск ведёт к выбранному совпадению, индексируется только сам справочник", async () => {
    publishedSignatures.push(...samples.map((s) => ({ ...s, itemId: null, articleId: null })));
    try {
      const result = await search();
      expect(result).toContain("Подписей: 2");
      expect(result).toContain("Клейм: 0");
      expect(result).not.toContain("Ничего не найдено");
      expect(result).toContain("entry=plate#signature-plate");
      expect(renderToStaticMarkup(await CollectorsPage())).toContain(SIGNATURES_PATH);
      expect((await sitemap()).filter((s) => s.url.endsWith(SIGNATURES_PATH))).toHaveLength(1);
      expect(await generateMetadata(props({ q: "AB" }))).toMatchObject({ robots: { index: false } });

      const host = document.createElement("div");
      document.body.append(host);
      const root = createRoot(host);
      Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
      try {
        const page = await Page(props({ q: ["AB", "ignored"], entry: "plate" }));
        act(() => root.render(page));
        expect(host.querySelector("details[open]")?.id).toBe("signature-plate");
        expect(host.querySelectorAll("details")).toHaveLength(2);
        const select = host.querySelector("select")!;
        act(() => {
          select.value = "model";
          select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(host.textContent).toContain("Совпадений нет");
        act(() => host.querySelector("button")!.click());
        expect(document.activeElement).toBe(host.querySelector("input"));
        expect(select.value).toBe("all");
        expect(host.querySelectorAll("details")).toHaveLength(4);
        expect(host.querySelector("details[open]")?.id).toBe("signature-vase");
        expect(host.querySelector('a[href^="/item/"],a[href^="/journal/"]')).toBeNull();
      } finally {
        act(() => root.unmount());
        host.remove();
      }
    } finally {
      publishedSignatures.length = 0;
    }
  });
});
