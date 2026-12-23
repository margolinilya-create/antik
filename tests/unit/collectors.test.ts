// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { generateMetadata } from "@/app/(storefront)/journal/page";
import { Directory } from "@/components/knowledge/Directory";
import { MotifLinks } from "@/components/reference/MotifLinks";
import { journalTopics } from "@/lib/journal-art";
import { JournalCover } from "@/components/journal/JournalCover";
import { rankMatches } from "@/lib/knowledge/rank";
import { mentionedTerms } from "@/lib/knowledge/related";

vi.mock("@/lib/knowledge/signature-index", () => ({ publishedSignatures: [] }));

function markup(element: React.ReactNode) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(element);
  return host;
}

describe("Коллекционеру", () => {
  it("12 направлений, только 4 открыты, журнал отдельно", () => {
    const host = markup(createElement(Directory, {}));
    expect(host.querySelectorAll("nav > div li")).toHaveLength(12);
    expect(host.querySelectorAll("details li")).toHaveLength(8);
    expect(host.querySelector("details a")).toBeNull();
    expect(host.querySelectorAll('a[href="/journal"]')).toHaveLength(1);
    expect(Array.from(host.querySelectorAll("li a"), a => a.getAttribute("href"))).toEqual([
      "/marki", "/marki/priznaki", "/brands", "/slovar",
    ]);
    const planned = [...host.querySelectorAll("nav > div li")].filter(li => li.textContent?.includes("В разработке"));
    expect(planned).toHaveLength(8);
    expect(planned.every(li => !li.querySelector("a,button,[tabindex]"))).toBe(true);
    expect(markup(createElement(Directory, { quick: true })).innerHTML).not.toContain("Подписи");
  });

  it("рисунок сбрасывает номер страницы и сохраняет остальные фильтры", () => {
    const host = markup(createElement(MotifLinks, { filters: { page: 3, country: "germaniya", color: "blue" } }));
    const link = host.querySelector("a")!;
    expect(link.hash).toBe("#results");
    expect(Object.fromEntries(new URL(link.href).searchParams)).toEqual({
      motif: "crossed_swords", country: "germaniya", color: "blue",
    });
  });

  it("точный термин перед похожими, пояснение в скобках не мешает", () => {
    const names = ["Кобальтовый декор", "Кобальт (кобальтовая краска)", "Кобальтовое стекло"];
    expect(rankMatches("КОБАЛЬТ", names, name => [name])).toEqual({ exact: true, rows: [names[1], names[0], names[2]] });
    const terms = [{ term_ru: names[1], slug: "kobalt", term_original: null, short_def_ru: null }];
    expect(mentionedTerms(terms, "Кобальт, фарфор")).toEqual(terms);
    expect(mentionedTerms(terms, "Кобальтовый декор")).toEqual([]);
  });

  it("рубрики сохраняют редакционный порядок при перестановке статей", () => {
    const posts = ["samovar", "ikon", "farfor", "gzhel", "steklo", "farfor-2", "serebro", "provenans", "foto"]
      .map(slug => ({ slug }));
    const expected = ["Экспертиза", "Фарфор", "Провенанс", "Гжель", "Стекло", "Иконы", "Серебро", "Самовары"];
    expect([...journalTopics(posts).values()]).toEqual(expected);
    expect([...journalTopics([...posts].reverse()).values()]).toEqual(expected);
    expect([...journalTopics(posts.slice(0, 2)).keys()]).toEqual(["ikony", "samovary"]);
    expect(journalTopics([]).size).toBe(0);
  });

  it("поиск и рубрики журнала не создают дубликаты в индексе", async () => {
    for (const filter of [{ topic: "farfor" }, { q: "Мейсен" }]) {
      const metadata = await generateMetadata({ searchParams: Promise.resolve(filter) });
      expect(metadata.robots).toEqual({ index: false, follow: true });
      expect(metadata.alternates?.canonical).toBeFalsy();
    }
  });

  it("без фотографии нет плашки", () => {
    expect(renderToStaticMarkup(createElement(JournalCover, { post: { title_ru: "Название", slug: "no-cover", cover_path: null } }))).toBe("");
  });
});
