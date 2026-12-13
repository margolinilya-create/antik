// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const queries = vi.hoisted(() => ({ items: vi.fn(), journal: vi.fn() }));
vi.mock("@/lib/queries/items", () => ({ searchItems: queries.items }));
vi.mock("@/lib/queries/content", () => ({ searchJournalPosts: queries.journal }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => createElement("a", { href, ...props }, children),
}));
vi.mock("@/components/catalog/ItemCard", () => ({
  ItemCard: ({ item }: { item: { slug: string } }) => createElement("a", { href: `/item/${item.slug}` }, item.slug),
}));
vi.mock("@/components/journal/JournalCard", () => ({
  JournalCard: ({ post }: { post: { slug: string } }) => createElement("a", { href: `/journal/${post.slug}` }, post.slug),
}));

import SearchPage from "@/app/(storefront)/search/page";

beforeEach(() => {
  queries.items.mockReset().mockResolvedValue({ items: [], total: 0 });
  queries.journal.mockReset().mockResolvedValue([]);
});

async function render(q: string) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(await SearchPage({ searchParams: Promise.resolve({ q }) }));
  return host;
}

describe("страница поиска: уточнение запроса и доступ к полной выдаче", () => {
  it("пустой запрос оставляет доступную GET-форму, без запроса к БД", async () => {
    const host = await render("   ");
    const form = host.querySelector<HTMLFormElement>('form[role="search"]')!;
    expect(form.getAttribute("action")).toBe("/search");
    expect(form.method).toBe("get");
    expect(form.querySelector<HTMLInputElement>('input[name="q"]')?.value).toBe("");
    expect(form.querySelector('input[name="q"]')?.getAttribute("aria-label")).toBe("Поисковый запрос");
    expect(form.querySelector("button")?.textContent).toContain("Найти");
    expect(queries.items).not.toHaveBeenCalled();
    expect(queries.journal).not.toHaveBeenCalled();
  });

  it.each([48, 49])("%i совпадений: продолжение доступно только после предела первой выдачи", async (total) => {
    queries.items.mockResolvedValue({ items: [{ id: "one", slug: "found-item" }], total });
    const q = "Lalique & ваза";
    const host = await render(`  ${q}  `);
    expect(host.querySelector<HTMLInputElement>('input[name="q"]')?.value).toBe(q);
    const more = [...host.querySelectorAll<HTMLAnchorElement>("a")].find((a) => a.textContent === "Все найденные предметы");
    if (total === 48) {
      expect(more).toBeUndefined();
    } else {
      expect(more).toBeDefined();
      const target = new URL(more!.getAttribute("href")!, "http://localhost");
      expect(target.pathname).toBe("/catalog");
      expect(target.searchParams.get("q")).toBe(q);
      expect(target.searchParams.get("sort")).toBe("relevance");
    }
  });

  it.each([6, 7])("%i статей: показывает до шести и честно сообщает о продолжении", async (count) => {
    queries.journal.mockResolvedValue(Array.from({ length: count }, (_, i) => ({ slug: `article-${i}` })));
    const host = await render("фарфор");
    expect(host.querySelectorAll('a[href^="/journal/article-"]')).toHaveLength(6);
    expect(host.textContent?.includes("Статей: больше 6")).toBe(count === 7);
    expect(host.querySelector('a[href="/journal"]')?.textContent).toBe(count === 7 ? "Перейти в журнал" : undefined);
    expect(host.textContent?.includes("Показаны первые 6 статей")).toBe(count === 7);
  });
});
