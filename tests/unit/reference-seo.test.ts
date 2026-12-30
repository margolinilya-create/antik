import { historyMetadata } from "@/lib/seo/history";
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/supabase/storage", () => ({
  publicImageUrl: (p: string | null | undefined) => (p ? `https://site.test/media/w1200/${p}` : null),
}));

import {
  clueTitle,
  countryTitle,
  datedGuide,
  factoryTitle,
  isMarkIndexable,
  markDescription,
  markTitle,
  MIN_DESCRIPTION_CHARS,
} from "@/lib/seo/reference";
import {
  buildFactoryJsonLd,
  buildImageObjectJsonLd,
  buildLinkListJsonLd,
  buildMarkJsonLd,
} from "@/lib/seo/jsonld";
import { countryByCode } from "@/lib/reference/countries";
import { BRAND_CONTENT_KEYS } from "@/lib/knowledge/keys";
import type { FactoryReference, MarkDetail, MarkImage, Source } from "@/lib/reference/types";
import { site } from "@/lib/site";

const source: Source = {
  id: "s1",
  title: "Музей",
  author: null,
  year: 2001,
  publisher: null,
  url: "https://museum.example/mark",
  kind: "museum",
  reliability: "primary",
  locator: null,
  supports: [],
};

const commons: MarkImage = {
  source: "commons",
  storage_path: "marks/x/1.webp",
  alt_ru: "Марка",
  author: "Автор",
  license: "CC BY-SA 4.0",
  license_url: "https://creativecommons.org/licenses/by-sa/4.0/",
  source_page_url: "https://commons.wikimedia.org/wiki/File:X.jpg",
  width: 800,
  height: 600,
};

const mark: MarkDetail = {
  id: "m1",
  slug: "mechi-s-tochkoy",
  maker_slug: "meissen",
  maker_name_ru: "Meissen",
  country_code: "DE",
  name_ru: "Мечи с точкой",
  inscription_text: null,
  inscription_translation_ru: null,
  inscription_translit: null,
  year_from: 1924,
  year_to: 1934,
  period_text: null,
  is_approximate: false,
  colors: ["blue"],
  motifs: ["crossed_swords"],
  mark_type: "underglaze",
  confidence: "high",
  image_path: null,
  placement_ru: null,
  description_ru: "а".repeat(MIN_DESCRIPTION_CHARS),
  dating_ru: null,
  fakes_ru: null,
  confusions_ru: null,
  notes_ru: null,
  seo_title: null,
  seo_description: null,
  status: "published",
  verified_at: null,
  updated_at: "2026-12-07T00:00:00Z",
  images: [commons],
  sources: [source],
  clues: [],
};

const factory: FactoryReference = {
  id: "f1",
  slug: "meissen",
  name_ru: "Мейсен",
  name_original: "Meissen",
  country_code: "DE",
  city: "Мейсен",
  active_from: 1710,
  active_to: null,
  kind: "factory",
  reference_body_ru: null,
  show_in_store: true,
  has_brand_page: true,
  reference_updated_at: null,
  marks: [],
  relations: [],
  sources: [],
};

describe("isMarkIndexable", () => {
  it("только опубликованная, с описанием и источником", () => {
    expect(isMarkIndexable(mark)).toBe(true);
    expect(isMarkIndexable({ ...mark, status: "review" })).toBe(false);
    expect(isMarkIndexable({ ...mark, description_ru: "а".repeat(MIN_DESCRIPTION_CHARS - 1) })).toBe(
      false,
    );
    expect(isMarkIndexable({ ...mark, sources: [] })).toBe(false);
    expect(isMarkIndexable({ ...mark, description_ru: null })).toBe(false);
  });
});

describe("заголовки", () => {
  it("марка: seo_title без бренда или из фактов", () => {
    expect(markTitle({ ...mark, seo_title: "X — RELIQUA" })).toBe("X");
    expect(markTitle(mark)).toBe("Клеймо Meissen · Мечи с точкой · 1924–1934");
  });

  it("без числовых дат сохраняет оговорку и не придумывает период", () => {
    const undated = { ...mark, year_from: null, year_to: null, period_text: "Пример 1945–1949 годов" };
    expect(markTitle(undated)).toContain("Пример 1945–1949 годов");
    expect(markDescription(undated)).toContain("Пример 1945–1949 годов");
    expect(markTitle({ ...undated, period_text: null })).not.toMatch(/годы не установлены|1945/);
    expect(markTitle({ ...undated, period_text: "после другой марки, годы не установлены" })).toMatch(/после другой марки$/);
  });

  it("фабрика, страна, надпись", () => {
    expect(factoryTitle(factory)).toBe("Клейма и марки Мейсен (Meissen)");
    expect(factoryTitle({ ...factory, name_original: null })).toBe("Клейма и марки Мейсен");
    expect(countryTitle(countryByCode("DE")!)).toBe("Клейма немецкого фарфора: фабрики и марки");
    expect(clueTitle({ phrase: "Made in Germany" })).toBe("«Made in Germany» на фарфоре: как датировать");
  });

  it.each(["lfz", "dulevo", "meissen", "gardner", "kuznetsov"])("краткое название привязано к фабрике и требует датированных клейм · %s", (key) => {
    const id = Object.keys(BRAND_CONTENT_KEYS).find((id) => BRAND_CONTENT_KEYS[id] === key)!;
    const f = { ...factory, id, slug: "renamed", marks: [mark] };
    expect(factoryTitle(f)).toContain("по годам");
    expect(datedGuide(f)?.hint.length).toBeGreaterThan(50);
    expect(datedGuide(f)?.hint.length).toBeLessThanOrEqual(160);
    expect(datedGuide({ ...f, marks: [{ ...mark, year_from: null, year_to: null }] })).toBeUndefined();
    expect(datedGuide({ ...f, marks: [] })).toBeUndefined();
    expect(datedGuide({ ...f, id: "another" })).toBeUndefined();
  });

  it("не дублирует название и не удлиняет заголовок полным фирменным именем", () => {
    const f = { ...factory, name_ru: "Мануфактура (ABC)" };
    expect(factoryTitle({ ...f, name_original: "ABC" })).toBe("Клейма и марки Мануфактура (ABC)");
    expect(factoryTitle({ ...f, name_original: "Полное историческое название мануфактуры" })).toBe("Клейма и марки Мануфактура (ABC)");
  });

  it("описание марки — не длиннее 160, без пустых частей", () => {
    const d = markDescription(mark);
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d).toContain("Meissen");
    expect(d).not.toMatch(/null|undefined/);
    expect(markDescription({ ...mark, seo_description: "Своё описание." })).toBe("Своё описание.");
  });
});

describe("JSON-LD справочника", () => {
  it("собирает разделы марки по порядку, без карточек и источников", () => {
    const ld = buildMarkJsonLd({
      ...mark, description_ru: "**Мечи**", dating_ru: "Дата", confusions_ru: "Сходство",
      fakes_ru: "Копии", notes_ru: "Примечание",
    });
    expect(ld["@id"]).toBe(`${ld.url}#article-body`);
    expect(ld.articleBody).toBe("Мечи\n\nДата\n\nСходство\n\nКопии\n\nПримечание");
    expect(ld.text).toBe(ld.articleBody);
    const empty = buildMarkJsonLd({ ...mark, description_ru: "  " });
    expect(empty).not.toHaveProperty("articleBody");
    expect(empty).not.toHaveProperty("text");
  });

  it("марка — Article без Offer", () => {
    const ld = buildMarkJsonLd(mark) as Record<string, unknown>;
    expect(ld["@type"]).toBe("Article");
    expect(ld).not.toHaveProperty("offers");
    expect((ld.about as { name: string }).name).toBe("Meissen");
    expect(ld.url).toBe(`${site.url}/marki/meissen/mechi-s-tochkoy`);
    expect(ld.citation).toEqual(["https://museum.example/mark"]);
  });

  it("редакционная подсказка получает подпись с оговоркой и ссылкой на источник", () => {
    const guide = {
      ...commons, source: "own_upload" as const, alt_ru: "По описанию · Буквы",
      storage_path: "marks/00000000-0000-4000-8000-000000000000/reliqua-reading-123abc456def.png",
    };
    const ld = buildImageObjectJsonLd(guide);
    expect(ld).toMatchObject({
      "@type": "ImageObject", creator: { "@type": "Organization", name: "RELIQUA" },
      description: expect.stringContaining("не подтверждён"), citation: commons.source_page_url,
      caption: guide.alt_ru,
    });
    expect(ld).not.toHaveProperty("license");
    expect(buildImageObjectJsonLd({ ...guide, source_page_url: "javascript:alert()" })).not.toHaveProperty("citation");
  });

  it("ImageObject — с атрибуцией для Commons, без изменений для своих фото", () => {
    expect(buildImageObjectJsonLd({ ...commons, source: "own_upload" })).toBeNull();
    const ld = buildImageObjectJsonLd(commons) as Record<string, unknown>;
    expect(ld.contentUrl).toBe("https://site.test/media/w1200/marks/x/1.webp");
    expect(ld.license).toBe(commons.license_url);
    expect(ld.acquireLicensePage).toBe(commons.source_page_url);
    expect(ld.creditText).toBe("Автор");
    expect(buildImageObjectJsonLd({ ...commons, storage_path: "" })).toBeNull();
  });

  it("музейная подпись остаётся атрибуцией коллекции", () => {
    const image = { ...commons, source: "museum" as const, author: "Музей", source_page_url: "https://example.org/item" };
    const ld = buildImageObjectJsonLd(image);
    expect(ld).toMatchObject({ creditText: "Музей", isBasedOn: image.source_page_url });
    expect(ld).not.toHaveProperty("creator");
  });

  it("ImageObject рисунка из книги: подпись и скан, без creator и страницы лицензии", () => {
    const book = { ...commons, source: "book" as const, author: "W. Chaffers, 1912, с. 544", source_page_url: "https://archive.org/details/x/page/544" };
    const ld = buildImageObjectJsonLd(book) as Record<string, unknown>;
    expect(ld.creditText).toBe("W. Chaffers, 1912, с. 544");
    expect(ld.isBasedOn).toBe("https://archive.org/details/x/page/544");
    expect(ld).not.toHaveProperty("creator");
    expect(ld).not.toHaveProperty("acquireLicensePage");
  });

  it("фабрика — Organization без даты закрытия, если она жива", () => {
    const ld = buildFactoryJsonLd(factory) as Record<string, unknown>;
    expect(ld["@type"]).toBe("Organization");
    expect(ld.foundingDate).toBe("1710");
    expect(ld).not.toHaveProperty("dissolutionDate");
    expect(ld.alternateName).toBe("Meissen");
  });

  it("список ссылок — абсолютные адреса", () => {
    const ld = buildLinkListJsonLd([{ url: "/marki/meissen", name: "Meissen" }]) as {
      itemListElement: { url: string }[];
    };
    expect(ld.itemListElement[0].url).toBe(`${site.url}/marki/meissen`);
  });
});

describe("Индексация проверенных историй", () => {
  it("допускает только пять проверенных профилей по идентификатору и при наличии материала", () => {
    const reviewed = ["lfz", "gardner", "kuznetsov", "dulevo", "popov"];
    for (const [id, key] of Object.entries(BRAND_CONTENT_KEYS)) {
      const entry = { ...factory, id, slug: "renamed", marks: [mark], sources: [source], reference_body_ru: "История ".repeat(80) };
      expect(Boolean(historyMetadata(entry))).toBe(reviewed.includes(key));
      expect(historyMetadata({ ...entry, has_brand_page: false })).toBeUndefined();
      expect(historyMetadata({ ...entry, sources: [] })).toBeUndefined();
      expect(historyMetadata({ ...entry, reference_body_ru: "Коротко" })).toBeUndefined();
      expect(historyMetadata({ ...entry, marks: [] })).toBeUndefined();
      const other = { ...entry, id: "new", slug: "lfz" };
      expect(historyMetadata(other)).toBeUndefined();
    }
  });
});
