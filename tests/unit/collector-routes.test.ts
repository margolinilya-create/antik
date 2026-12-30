// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarkFinder } from "@/components/reference/MarkFinder";
import { MotifLinks } from "@/components/reference/MotifLinks";
import { countMarkFacets } from "@/lib/reference/facets";
import { articleMarks, articleTerms, clueMarks, cluesForMark, furtherReading } from "@/lib/knowledge/connections";
import { glossaryTopics, inGlossaryTopic, relatedTerms } from "@/lib/knowledge/glossary";
import { brandTopicSlugs } from "@/lib/knowledge/topics";
import { normalizeKnowledgeText, resolveMarkQuery } from "@/lib/knowledge/search";
import { findKnowledgeBrands, type KnowledgeBrand } from "@/lib/knowledge/brands";

describe("переходы по опубликованным клеймам", () => {
  const counts = countMarkFacets([
    { colors: ["blue", "blue"], motifs: ["double_eagle"], mark_type: "stamp", maker: { country_code: "RU" } },
    { colors: ["gold"], motifs: ["double_eagle"], mark_type: null, maker: { country_code: "RU" } },
  ]);
  it("скрывает пустые значения и считает один знак только один раз", () => {
    const html = renderToStaticMarkup(createElement(MarkFinder, { counts, filters: { page: 1 } }));
    expect(html).toContain("Россия (2)");
    expect(html).toContain("синий (1)");
    expect(html).toContain("Двуглавый орёл (2)");
    expect(html).not.toContain("Якорь");
    expect(html).not.toContain("СССР");
    const nav = renderToStaticMarkup(createElement(MotifLinks, { counts: counts.motif }));
    expect(nav).toContain("motif=double_eagle#results");
    expect(nav).not.toContain("motif=crown");
  });
  it("сохраняет пустой фильтр из старой ссылки, чтобы его можно было снять", () => {
    const html = renderToStaticMarkup(createElement(MarkFinder, { counts, filters: { page: 1, country: "sssr" } }));
    expect(html).toContain("СССР (0)");
    expect(html).toContain("Сбросить");
  });
});

describe("написание названия в справочниках", () => {
  it.each([
    ["Мейссен", "meissen"], ["клейма Мейсен", "meissen"], ["MEISSEN", "meissen"],
    ["Розенталь", "rosenthal"], ["Rosenthal", "rosenthal"], ["ИФЗ", "lfz"], ["лфз", "lfz"],
    ["Дулёво", "dulevo"], ["Дулево", "dulevo"], ["Дерби", "derby-porcelain-factory"],
  ])("%s → %s", (q, key) => {
    const brand = { slug: "renamed", editorial_key: key, name_ru: "Название" } as KnowledgeBrand;
    expect(findKnowledgeBrands([brand], q)).toEqual([brand]);
    expect(resolveMarkQuery({ q, color: "blue", page: 2 }).filters).toMatchObject({ maker: key, q: undefined, color: "blue", page: 2 });
  });
  it("различает варианты надписи и конкретную фабрику", () => {
    expect(resolveMarkQuery({ q: "КПМ", page: 1 }).filters).toEqual({ q: "KPM", page: 1 });
    expect(resolveMarkQuery({ q: "K.P.M.", page: 1 }).filters.maker).toBeUndefined();
    expect(resolveMarkQuery({ q: "клеймо", page: 1 }).filters.q).toBe("клеймо");
    expect(resolveMarkQuery({ q: "ЛФЗ СССР", page: 1 }).filters.maker).toBeUndefined();
    expect(resolveMarkQuery({ q: "Мейсен 1750", page: 1 }).filters).toMatchObject({ maker: "meissen", year: 1750 });
    expect(resolveMarkQuery({ q: "Мейсен 1750", year: 1800, page: 1 }).filters.year).toBe(1800);
    expect(normalizeKnowledgeText("Твёрдый фарфор")).toBe(normalizeKnowledgeText("твердый фарфор"));
    expect(normalizeKnowledgeText("Fabergé")).toBe("faberge");
  });
});

describe("редакционные связи", () => {
  it("связывает все термины и не выводит исходную или скрытую страницу", () => {
    const topics = glossaryTopics.flatMap(t => t.groups.flat());
    const terms = [...new Set(topics)].map(slug => ({ slug, term_ru: slug, term_original: null, short_def_ru: null }));
    expect(terms.length).toBeGreaterThanOrEqual(58);
    for (const { slug } of terms) {
      const links = relatedTerms(terms, slug, "");
      expect(links.length).toBeGreaterThan(0);
      expect(links.some(link => link.slug === slug)).toBe(false);
    }
    const materials = glossaryTopics.find(t => t.key === "materials")!;
    expect(inGlossaryTopic(materials, "polevoy-shpat")).toBe(true);
    expect(inGlossaryTopic(materials, "mayolika")).toBe(true);
    expect(inGlossaryTopic(materials, "restavratsiya-farfora")).toBe(false);
    expect(relatedTerms(terms.filter(t => t.slug === "serviz"), "serviz", "serviz")).toEqual([]);
    for (const keys of articleTerms.values()) for (const key of keys) expect(topics).toContain(key);
  });
  it("у статьи есть фабрика и отдельная карточка, рекомендации исключают саму статью", () => {
    expect(articleMarks.size).toBeGreaterThanOrEqual(5);
    for (const [article, mark] of articleMarks) {
      expect(brandTopicSlugs(mark.split("/")[0]).posts).toContain(article);
      expect(furtherReading(article)).not.toContain(article);
      expect(furtherReading(article).length).toBeGreaterThan(0);
    }
    expect(brandTopicSlugs("unknown").posts).toEqual([]);
    expect(furtherReading("unknown")).toEqual([]);
  });
  it("связывает надпись с конкретным знаком в обе стороны", () => {
    expect(clueMarks.get("made-in-germany")).toContain("schirnding/made-in-germany");
    expect(cluesForMark("other/made-in-germany")).toEqual([]);
    for (const [clue, paths] of clueMarks) {
      for (const path of paths) expect(cluesForMark(path)).toContain(clue);
    }
  });
});
