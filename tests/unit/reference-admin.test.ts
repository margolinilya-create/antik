import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  clueSchema,
  markImageMetaSchema,
  makerReferenceSchema,
  markSchema,
  sourceLinkSchema,
  sourceSchema,
} from "@/lib/validation/reference";
import { cluePaths, factoryPaths, makerTermPaths, markPaths } from "@/lib/admin/reference";
import { isExpectedFailure, referenceSaveError, taxonomySaveErrorMessage } from "@/lib/admin/errors";
import { isClueIndexable } from "@/lib/seo/reference";
import { fieldErrorsOf } from "@/lib/validation/text";

const MAKER = "a1000000-0000-4000-8000-000000000001";
const SOURCE = "d1000000-0000-4000-8000-000000000001";

const errorsOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  r.success ? {} : fieldErrorsOf(r.error!.issues);

describe("markSchema", () => {
  it("минимальная марка: фабрика и название; пустое — null, массивы пустые", () => {
    const r = markSchema.parse({ maker_id: MAKER, name_ru: " Мечи ", slug: "", mark_type: "", year_from: "" });
    expect(r).toMatchObject({
      maker_id: MAKER,
      name_ru: "Мечи",
      slug: null,
      mark_type: null,
      year_from: null,
      colors: [],
      motifs: [],
      confidence: "low",
      is_approximate: false,
      sort_order: 0,
    });
  });

  it("кириллица в адресе — транслит", () => {
    expect(markSchema.parse({ maker_id: MAKER, name_ru: "Мечи", slug: "Мечи с точкой" }).slug).toBe("mechi-s-tochkoi");
  });

  it("ошибки — у своих полей, все сразу (Review Focus 1)", () => {
    const e = errorsOf(
      markSchema.safeParse({
        maker_id: "x",
        name_ru: "",
        mark_type: "laser",
        colors: ["blue", "neon"],
        motifs: ["crown", "ufo"],
        year_from: "1900",
        year_to: "1850",
        confidence: "certain",
      }),
    );
    expect(e.maker_id).toBe("Выберите фабрику");
    expect(e.name_ru).toBe("Укажите название");
    expect(e.mark_type).toBe("Тип марки: выберите из списка");
    expect(e.colors).toBe("Цвет: выберите из списка");
    expect(e.motifs).toBe("Мотив: выберите из списка");
    expect(e.confidence).toBe("Достоверность: выберите из списка");
    expect(e.year_to).toBe("«Год до» не может быть раньше «Год от»");
  });

  it("год из будущего и не число — ошибка у поля", () => {
    const next = new Date().getFullYear() + 1;
    const e = errorsOf(markSchema.safeParse({ maker_id: MAKER, name_ru: "М", year_from: String(next), year_to: "abc" }));
    expect(e.year_from).toMatch(/^Год от: целое число от 1 до \d{4}$/);
    expect(e.year_to).toMatch(/^Год до: целое число/);
  });
});

describe("clueSchema и sourceSchema", () => {
  it("надпись: фраза обязательна, годы по порядку", () => {
    const e = errorsOf(clueSchema.safeParse({ phrase: " ", year_from: "1950", year_to: "1949" }));
    expect(e.phrase).toBe("Укажите надпись");
    expect(e.year_to).toBe("«Год до» не может быть раньше «Год от»");
    expect(clueSchema.parse({ phrase: "Made in Germany", slug: "" })).toMatchObject({ phrase: "Made in Germany", slug: null });
  });

  it("источник: название обязательно, ссылка только http(s), вид и надёжность — из списка", () => {
    const e = errorsOf(sourceSchema.safeParse({ title: "", url: "javascript:alert(1)", kind: "blog", reliability: "x" }));
    expect(e.title).toBe("Укажите название источника");
    expect(e.url).toBe("Ссылка: адрес http(s)://…");
    expect(e.kind).toBe("Вид: выберите из списка");
    expect(e.reliability).toBe("Надёжность: выберите из списка");
    expect(sourceSchema.parse({ title: "Röntgen", url: "", year: "1981" })).toMatchObject({
      title: "Röntgen",
      url: null,
      year: 1981,
      kind: "web",
      reliability: "secondary",
    });
  });

  it("ссылка на источник: uuid, место в источнике, что подтверждает — только из словаря", () => {
    expect(sourceLinkSchema.parse({ source_id: SOURCE, locator: " с. 12 ", supports: ["years"] })).toEqual({
      source_id: SOURCE,
      locator: "с. 12",
      supports: ["years"],
    });
    expect(errorsOf(sourceLinkSchema.safeParse({ source_id: "x", supports: ["magic"] }))).toEqual({
      source_id: "Выберите источник",
      supports: "Подтверждает: выберите из списка",
    });
  });
});

describe("markImageMetaSchema (Review Focus 3)", () => {
  const commons = {
    source: "commons",
    author: "Jane Doe",
    license: "CC BY-SA 4.0",
    source_page_url: "https://commons.wikimedia.org/wiki/File:Meissen_mark.jpg",
  };

  it("Commons с автором, лицензией и страницей Commons — принимается", () => {
    expect(markImageMetaSchema.parse({ ...commons, alt_ru: "Марка" })).toMatchObject({
      source: "commons",
      author: "Jane Doe",
      license: "CC BY-SA 4.0",
      alt_ru: "Марка",
      license_url: null,
    });
  });

  it("Commons без автора, с чужой лицензией или страницей не с Commons — отказ", () => {
    const e = errorsOf(
      markImageMetaSchema.safeParse({ source: "commons", author: "", license: "All rights reserved", source_page_url: "http://example.com/x" }),
    );
    expect(e.author).toBe("Commons: укажите автора");
    expect(e.license).toBe("Лицензия: только PD, CC0, CC BY или CC BY-SA");
    expect(e.source_page_url).toBe("Страница файла: адрес https://commons.wikimedia.org/…");
  });

  it("рисунок из книги: автор, лицензия и ссылка на скан обязательны (ссылка — любой http(s))", () => {
    expect(
      markImageMetaSchema.parse({
        source: "book",
        author: "W. Chaffers, Marks and Monograms, 1912, с. 544",
        license: "Public domain",
        source_page_url: "https://archive.org/details/x/page/544",
      }),
    ).toMatchObject({ source: "book", license: "Public domain" });
    const e = errorsOf(markImageMetaSchema.safeParse({ source: "book", author: "", license: "", source_page_url: "ftp://x" }));
    expect(e.author).toBe("Книга: укажите автора, название, год и страницу");
    expect(e.license).toBe("Книга: укажите лицензию (для старых изданий — Public domain)");
    expect(e.source_page_url).toBe("Скан книги: адрес http(s)://…");
  });

  it("музей требует указать авторство, лицензию и страницу экспоната", () => {
    const valid = { source: "museum", author: "Музей", license: "Public domain", source_page_url: "https://example.org/item" };
    expect(markImageMetaSchema.parse(valid)).toMatchObject(valid);
    const errors = errorsOf(markImageMetaSchema.safeParse({ source: "museum", source_page_url: "ftp://example.org" }));
    expect(Object.keys(errors).sort()).toEqual(["author", "license", "source_page_url"]);
  });

  it("своё фото — атрибуция не нужна", () => {
    expect(markImageMetaSchema.parse({ source: "own_upload" })).toMatchObject({ source: "own_upload", author: null, license: null });
  });
});

describe("makerReferenceSchema", () => {
  it("сохраняет вид «Традиция»", () => {
    expect(makerReferenceSchema.parse({ kind: "tradition" }).kind).toBe("tradition");
  });

  it("страна — только из списка справочника, годы по порядку", () => {
    const e = errorsOf(makerReferenceSchema.safeParse({ kind: "factory", country_code: "XX", active_from: "1900", active_to: "1800" }));
    expect(e.country_code).toBe("Страна: выберите из списка");
    expect(e.active_to).toBe("«Год до» не может быть раньше «Год от»");
  });

  it("флажки и пустые поля", () => {
    expect(makerReferenceSchema.parse({ kind: "factory", country_code: "DE", show_in_store: false })).toMatchObject({
      kind: "factory",
      country_code: "DE",
      city: null,
      show_in_store: false,
      reference_status: "draft",
    });
  });
});

describe("пути ревалидации (Review Focus 5)", () => {
  it("марка: хаб, фабрика, страна, страница, надписи; перенос и смена адреса — и старые", () => {
    const p = markPaths({
      makerSlug: "meissen",
      slug: "mechi",
      oldMakerSlug: "kpm",
      oldSlug: "mechi-old",
      countrySlugs: ["germaniya"],
      published: true,
    });
    expect(p.revalidate).toEqual(
      expect.arrayContaining([
        "/marki",
        "/sitemap.xml",
        "/marki/meissen",
        "/marki/meissen/mechi",
        "/marki/kpm",
        "/marki/kpm/mechi-old",
        "/marki/strana/germaniya",
        "/(storefront)/marki/priznaki/[slug]",
        "/admin/marks",
      ]),
    );
    expect(new Set(p.revalidate).size).toBe(p.revalidate.length);
    expect(p.ping).toEqual(expect.arrayContaining(["/marki/meissen/mechi", "/marki/kpm/mechi-old"]));
  });

  it("черновик: ревалидация есть, IndexNow — нет", () => {
    expect(markPaths({ makerSlug: "meissen", slug: "mechi", countrySlugs: [], published: false }).ping).toEqual([]);
  });

  it("марка сбрасывает карточки предметов и страницы брендов, где видно её название", () => {
    const p = markPaths({ makerSlug: "meissen", slug: "mechi", countrySlugs: [], published: false });
    expect(p.revalidate).toEqual(expect.arrayContaining(["/(storefront)/item/[slug]", "/(storefront)/maker/[slug]"]));
  });

  it("правка мастера в справочниках сбрасывает его страницы в /marki — старый и новый адрес", () => {
    const p = makerTermPaths(["meissen-new", "meissen", undefined]);
    expect(p.revalidate).toEqual(
      expect.arrayContaining([
        "/marki",
        "/marki/meissen-new",
        "/marki/meissen",
        "/(storefront)/category/[slug]",
        "/(storefront)/item/[slug]",
        "/(storefront)/marki/[maker]/[mark]",
        "/(storefront)/marki/strana/[country]",
      ]),
    );
    expect(p.ping).toEqual([]);
  });

  it("updateTaxonomyTerm для мастеров сбрасывает справочник /marki", () => {
    const src = readFileSync(path.resolve(__dirname, "../../app/(admin)/admin/actions.ts"), "utf8");
    const fn = src.slice(src.indexOf("export async function updateTaxonomyTerm"), src.indexOf("export async function deleteTaxonomyTerm"));
    expect(fn).toMatch(/applyPaths\(makerTermPaths\(/);
  });

  it("надпись и фабрика", () => {
    const c = cluePaths({ slug: "bavaria", oldSlug: "bavariya", published: true });
    expect(c.revalidate).toEqual(
      expect.arrayContaining(["/marki/priznaki", "/marki/priznaki/bavaria", "/marki/priznaki/bavariya", "/sitemap.xml"]),
    );
    expect(c.ping).toContain("/marki/priznaki/bavaria");
    const f = factoryPaths({ slug: "meissen", countrySlugs: ["germaniya", "avstriya"], published: false });
    expect(f.revalidate).toEqual(
      expect.arrayContaining([
        "/marki",
        "/marki/meissen",
        "/maker/meissen",
        "/brands",
        "/(storefront)/category/[slug]",
        "/(storefront)/item/[slug]",
        "/marki/strana/germaniya",
        "/marki/strana/avstriya",
        "/(storefront)/marki/[maker]/[mark]",
      ]),
    );
    expect(f.ping).toEqual([]);
  });
});

describe("ошибки сохранения справочника (Review Focus 2)", () => {
  const pg = (code: string, constraint?: string) => ({
    code,
    message: constraint ? `violates constraint "${constraint}"` : "x",
  });

  it("адрес, годы, зарезервированный slug, связь, сбой", () => {
    expect(referenceSaveError(pg("23505", "marks_maker_slug_key"))).toEqual({
      error: "Такой адрес (slug) уже есть у этой фабрики.",
      field: "slug",
    });
    expect(referenceSaveError(pg("23505", "dating_clues_slug_key"))).toEqual({
      error: "Такой адрес (slug) уже занят.",
      field: "slug",
    });
    expect(referenceSaveError(pg("23514", "marks_years_order"))).toEqual({
      error: "«Год до» не может быть раньше «Год от»",
      field: "year_to",
    });
    expect(referenceSaveError(pg("23514", "marks_slug_check")).field).toBe("slug");
    expect(referenceSaveError(pg("23503")).error).toBe("Связанная запись не найдена — обновите страницу.");
    expect(referenceSaveError(pg("XX000")).error).toBe("Не удалось сохранить: сбой сервера. Попробуйте ещё раз.");
  });

  it("зарезервированный адрес фабрики — понятный текст и в справочниках", () => {
    const msg = "Адреса strana и priznaki заняты справочником марок — выберите другой.";
    expect(referenceSaveError(pg("23514", "makers_reference_slug_reserved")).error).toBe(msg);
    expect(taxonomySaveErrorMessage("23514", "сохранить", "makers_reference_slug_reserved")).toBe(msg);
  });

  it("RF001 (фабрика с марками) — ожидаемый отказ", () => {
    expect(isExpectedFailure("RF001")).toBe(true);
  });
});

describe("isClueIndexable", () => {
  const long = "а".repeat(300);
  const src = [{ id: SOURCE }] as never[];
  it("объяснение от 300 символов и источник", () => {
    expect(isClueIndexable({ explanation_ru: long, sources: src })).toBe(true);
    expect(isClueIndexable({ explanation_ru: long.slice(1), sources: src })).toBe(false);
    expect(isClueIndexable({ explanation_ru: long, sources: [] })).toBe(false);
    expect(isClueIndexable({ explanation_ru: null, sources: src })).toBe(false);
  });
});

describe("indexReasons — почему запись закрыта от поисковиков", () => {
  it("коротко и по делу", async () => {
    const { indexReasons } = await import("@/lib/admin/reference");
    expect(indexReasons({ textLength: 299, sourceCount: 0 })).toEqual([
      "описание короче 300 символов (сейчас 299)",
      "нет ни одного источника",
    ]);
    expect(indexReasons({ textLength: 300, sourceCount: 1 })).toEqual([]);
  });
});
