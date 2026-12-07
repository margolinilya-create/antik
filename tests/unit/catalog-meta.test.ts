import { describe, expect, it } from "vitest";
import { CATALOG_PAGE_SIZE, catalogMetadata, isBlank } from "@/lib/seo/catalog-meta";

const NOINDEX = { index: false, follow: true };
/** 100 предметов — 5 страниц по 24. */
const TOTAL = 100;

describe("catalogMetadata — canonical и robots каталога (CLAUDE.md §8)", () => {
  it("без фильтров, страница 1 — canonical /catalog, индексируется", () => {
    const meta = catalogMetadata({}, TOTAL);
    expect(meta.alternates).toEqual({ canonical: "/catalog" });
    expect(meta.robots).toBeUndefined();
    expect(meta.title).toBe("Каталог антиквариата");
  });

  it("только sort — canonical без sort", () => {
    const meta = catalogMetadata({ sort: "price_asc" }, TOTAL);
    expect(meta.alternates).toEqual({ canonical: "/catalog" });
    expect(meta.robots).toBeUndefined();
  });

  it("page=1 и мусор в page — как первая страница", () => {
    expect(catalogMetadata({ page: "1" }, TOTAL).alternates).toEqual({ canonical: "/catalog" });
    expect(catalogMetadata({ page: "abc" }, TOTAL).alternates).toEqual({ canonical: "/catalog" });
  });

  it("без фильтров, страница N ≥ 2 — canonical на себя и «— страница N» в заголовке", () => {
    const meta = catalogMetadata({ page: "2", sort: "price_desc" }, TOTAL);
    expect(meta.alternates).toEqual({ canonical: "/catalog?page=2" });
    expect(meta.title).toBe("Каталог антиквариата — страница 2");
    expect(meta.robots).toBeUndefined();
  });

  it.each([
    ["category", "farfor", "/category/farfor"],
    ["era", "modern", "/era/modern"],
    ["maker", "kuznetsov", "/maker/kuznetsov"],
  ])("ровно один %s — canonical на лендинг, sort и page не учитываются", (key, slug, canonical) => {
    expect(catalogMetadata({ [key]: slug }, TOTAL).alternates).toEqual({ canonical });
    const meta = catalogMetadata({ [key]: slug, sort: "price_asc", page: "2" }, TOTAL);
    expect(meta.alternates).toEqual({ canonical });
    expect(meta.robots).toBeUndefined();
  });

  it.each([
    ["material", { material: "serebro" }],
    ["condition", { condition: "excellent" }],
    ["price_min", { price_min: "1000" }],
    ["price_max", { price_max: "1000" }],
  ])("фасет без лендинга (%s) — noindex, follow, без canonical", (_name, sp) => {
    const meta = catalogMetadata(sp, TOTAL);
    expect(meta.robots).toEqual(NOINDEX);
    expect(meta.alternates).toBeUndefined();
  });

  it("комбинация фасетов — noindex, follow, без canonical", () => {
    for (const sp of [
      { category: "farfor", era: "modern" },
      { category: "farfor", material: "serebro" },
      { maker: "kuznetsov", condition: "good" },
    ]) {
      const meta = catalogMetadata(sp, TOTAL);
      expect(meta.robots).toEqual(NOINDEX);
      expect(meta.alternates).toBeUndefined();
    }
  });

  it("поиск q — noindex, follow, без canonical; пустой q — как без него", () => {
    const meta = catalogMetadata({ q: "ваза" }, TOTAL);
    expect(meta.robots).toEqual(NOINDEX);
    expect(meta.alternates).toBeUndefined();
    expect(catalogMetadata({ q: "  " }, TOTAL).alternates).toEqual({ canonical: "/catalog" });
  });

  it("страница за последней — noindex, follow, без canonical (ответ остаётся 200)", () => {
    const last = Math.ceil(TOTAL / CATALOG_PAGE_SIZE);
    expect(catalogMetadata({ page: String(last) }, TOTAL).robots).toBeUndefined();
    const meta = catalogMetadata({ page: String(last + 1) }, TOTAL);
    expect(meta.robots).toEqual(NOINDEX);
    expect(meta.alternates).toBeUndefined();
    expect(catalogMetadata({ page: "999", category: "farfor" }, TOTAL).robots).toEqual(NOINDEX);
    expect(catalogMetadata({ page: "2" }, 0).robots).toEqual(NOINDEX);
  });

  it("фасет лендинга без предметов или с некорректным slug — noindex, а не canonical в никуда", () => {
    expect(catalogMetadata({ category: "net-takogo" }, 0).robots).toEqual(NOINDEX);
    expect(catalogMetadata({ category: "net-takogo" }, 0).alternates).toBeUndefined();
    expect(catalogMetadata({ category: "" }, TOTAL).robots).toEqual(NOINDEX);
    expect(catalogMetadata({ category: "../admin" }, TOTAL).robots).toEqual(NOINDEX);
    expect(catalogMetadata({ category: ["farfor", "mebel"] }, TOTAL).robots).toEqual(NOINDEX);
  });

  it("служебные параметры (utm_*, yclid) не меняют canonical", () => {
    expect(catalogMetadata({ utm_source: "share", yclid: "1" }, TOTAL).alternates).toEqual({ canonical: "/catalog" });
  });
});

describe("пустой фасет — как отсутствующий (W2-P: ?material= не фильтрует)", () => {
  it.each([
    [{ material: "" }],
    [{ material: "  " }],
    [{ condition: "" }],
    [{ material: "", sort: "price_asc" }],
  ])("%j → canonical /catalog", (sp) => {
    const meta = catalogMetadata(sp, TOTAL);
    expect(meta.alternates?.canonical).toBe("/catalog");
    expect(meta.robots).toBeUndefined();
  });

  it("пустой фасет рядом с лендинговым — canonical на лендинг", () => {
    expect(catalogMetadata({ category: "farfor", material: "" }, TOTAL).alternates?.canonical).toBe("/category/farfor");
  });
});

describe("isBlank — одна проверка пустого параметра для метаданных и страницы каталога", () => {
  it.each([
    [undefined, true],
    ["", true],
    ["  ", true],
    ["serebro", false],
    [["serebro"], false],
  ] as const)("%j → %s", (v, blank) => {
    expect(isBlank(v as string | string[] | undefined)).toBe(blank);
  });
});
