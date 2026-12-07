import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className }, props.children as never),
}));
// Подписка тянет server actions (server-only); для ссылок подвала она не нужна.
vi.mock("@/components/marketing/Newsletter", () => ({ Newsletter: () => null }));

import { SiteFooter } from "@/components/layout/SiteFooter";

const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("SiteFooter — колонка «Разделы» ведёт на лендинги видимых разделов", () => {
  it("каждый раздел — ссылка /category/<slug> с названием", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        categories: [
          { slug: "zhivopis", name_ru: "Живопись" },
          { slug: "farfor", name_ru: "Фарфор" },
        ],
      }),
    );
    expect(html).toContain("Разделы");
    expect(html).toContain('<a href="/category/zhivopis" class="text-muted transition-colors hover:text-ink">Живопись</a>');
    expect(html).toContain('<a href="/category/farfor" class="text-muted transition-colors hover:text-ink">Фарфор</a>');
    // Порядок — как пришёл (sort_order из БД); остальные колонки на месте.
    const links = hrefs(html);
    expect(links.indexOf("/category/zhivopis")).toBeLessThan(links.indexOf("/category/farfor"));
    expect(links).toContain("/catalog");
    expect(links).toContain("/guarantees");
  });

  it("без разделов (сбой чтения) — колонки нет, подвал прежний", () => {
    const html = renderToStaticMarkup(createElement(SiteFooter, { categories: [] }));
    expect(html).not.toContain("Разделы");
    expect(hrefs(html).some((h) => h.startsWith("/category/"))).toBe(false);
    expect(hrefs(html)).toContain("/catalog");
  });
});
