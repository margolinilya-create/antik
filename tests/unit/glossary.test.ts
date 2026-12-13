import { describe, expect, it } from "vitest";
import {
  groupByLetter,
  isTermIndexable,
  termDescription,
  termTitle,
  GLOSSARY_PATH,
} from "@/lib/reference/glossary";
import { buildDefinedTermJsonLd } from "@/lib/seo/jsonld";
import { pathsForWebhook, webhookSchema } from "@/lib/revalidate/webhook";
import type { GlossaryTermDetail } from "@/lib/reference/glossary";
import type { Source } from "@/lib/reference/types";
import { site } from "@/lib/site";

const source: Source = {
  id: "s1",
  title: "Музей",
  author: null,
  year: null,
  publisher: null,
  url: "https://museum.example/biskvit",
  kind: "museum",
  reliability: "authoritative",
  locator: null,
  supports: ["description"],
};

const term = (over: Partial<GlossaryTermDetail> = {}): GlossaryTermDetail => ({
  slug: "biskvit",
  term_ru: "Бисквит",
  term_original: "biscuit",
  short_def_ru: "Неглазурованный фарфор после обжига.",
  body_ru: "б".repeat(300),
  seo_title: null,
  seo_description: null,
  updated_at: "2026-12-08T00:00:00Z",
  sources: [source],
  material: null,
  technique: null,
  ...over,
});

describe("словарь: индексация", () => {
  it("термин с текстом от 300 символов и источником индексируется", () => {
    expect(isTermIndexable(term())).toBe(true);
  });
  it("короткий текст — noindex", () => {
    expect(isTermIndexable(term({ body_ru: "б".repeat(299) }))).toBe(false);
  });
  it("пробелы по краям не считаются", () => {
    expect(isTermIndexable(term({ body_ru: ` ${"б".repeat(298)} ` }))).toBe(false);
  });
  it("без источника — noindex", () => {
    expect(isTermIndexable(term({ sources: [] }))).toBe(false);
  });
});

describe("словарь: заголовок и описание", () => {
  it("заголовок по умолчанию — термин, оригинал и «что это»", () => {
    expect(termTitle(term())).toBe("Бисквит (biscuit) в фарфоре: что это");
  });
  it("без оригинала — без скобок", () => {
    expect(termTitle(term({ term_original: null }))).toBe("Бисквит в фарфоре: что это");
  });
  it("свой seo_title владельца — без бренда в конце", () => {
    expect(termTitle(term({ seo_title: "Бисквит — RELIQUA" }))).toBe("Бисквит");
  });
  it("описание — seo_description, иначе краткое определение, не длиннее 160", () => {
    expect(termDescription(term({ seo_description: "Своё описание." }))).toBe("Своё описание.");
    expect(termDescription(term())).toContain("Неглазурованный фарфор после обжига.");
    expect(termDescription(term({ short_def_ru: "о".repeat(400) })).length).toBeLessThanOrEqual(160);
  });
  it("без краткого определения — нейтральное описание без «магазина»", () => {
    const d = termDescription(term({ short_def_ru: null }));
    expect(d).toContain("Бисквит");
    expect(d).not.toMatch(/магазин/i);
  });
});

describe("словарь: алфавит", () => {
  it("ставит термин в кавычках под его буквой, а не под знаком пунктуации", () => {
    const groups = groupByLetter([{ term_ru: "«Кобальтовая сетка»" }, { term_ru: "Кобальт" }, { term_ru: "…Ёлочный декор" }]);
    expect(groups.map((g) => g.letter)).toEqual(["Е", "К"]);
    expect(groups[1].terms).toHaveLength(2);
  });
  it("группирует по первой букве в русском порядке, Ё — вместе с Е, латиница в конце", () => {
    const groups = groupByLetter([
      { slug: "lyustr", term_ru: "люстр", term_original: null, short_def_ru: null },
      { slug: "biskvit", term_ru: "Бисквит", term_original: null, short_def_ru: null },
      { slug: "emal", term_ru: "Эмаль", term_original: null, short_def_ru: null },
      { slug: "bone", term_ru: "Бисквитный рельеф", term_original: null, short_def_ru: null },
      { slug: "elka", term_ru: "Ёлочный декор", term_original: null, short_def_ru: null },
      { slug: "eng", term_ru: "Engobe", term_original: null, short_def_ru: null },
    ]);
    expect(groups.map((g) => g.letter)).toEqual(["Б", "Е", "Л", "Э", "E"]);
    expect(groups[0].terms.map((t) => t.slug)).toEqual(["biskvit", "bone"]);
  });
});

describe("словарь: DefinedTerm", () => {
  it("термин в наборе терминов словаря, с адресом и определением", () => {
    const ld = buildDefinedTermJsonLd(term());
    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "DefinedTerm",
      name: "Бисквит",
      alternateName: "biscuit",
      description: "Неглазурованный фарфор после обжига.",
      url: `${site.url}${GLOSSARY_PATH}/biskvit`,
      inDefinedTermSet: { "@type": "DefinedTermSet", url: `${site.url}${GLOSSARY_PATH}` },
    });
  });
  it("без оригинала и определения — без пустых полей", () => {
    const ld = buildDefinedTermJsonLd(term({ term_original: null, short_def_ru: null }));
    expect(ld).not.toHaveProperty("alternateName");
    expect(ld).not.toHaveProperty("description");
  });
});

describe("словарь: вебхук", () => {
  const upd = (table: string, record: object | null, old_record: object | null = null) =>
    webhookSchema.parse({ type: "UPDATE", table, schema: "public", record, old_record });

  it("термин: список, sitemap, оба адреса при смене slug", () => {
    expect(pathsForWebhook(upd("glossary_terms", { slug: "novyj" }, { slug: "staryj" }))).toEqual(
      expect.arrayContaining(["/slovar", "/sitemap.xml", "/slovar/novyj", "/slovar/staryj"]),
    );
  });
  it("источники термина и общий источник сбрасывают шаблон страницы термина", () => {
    for (const table of ["glossary_sources", "reference_sources"]) {
      expect(pathsForWebhook(upd(table, {})), table).toEqual(
        expect.arrayContaining(["/sitemap.xml", "/(storefront)/slovar/[term]"]),
      );
    }
  });
});
