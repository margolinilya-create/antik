import { describe, it, expect } from "vitest";
import { mapMarkImages, mapSources, neighbors, toMarkSummary } from "@/lib/reference/map";
import type { MarkSummary } from "@/lib/reference/types";
import { markGuide } from "@/lib/reference/guide";

describe("mapSources", () => {
  it("первоисточники раньше вторичных, затем по году", () => {
    const rows = [
      { locator: null, supports: null, source: { id: "a", title: "Сайт", url: null, kind: "web", reliability: "secondary", year: 2010 } },
      { locator: "с. 12", supports: ["years"], source: { id: "b", title: "Музей", url: "https://m.example", kind: "museum", reliability: "primary", year: 2020 } },
      { locator: null, supports: [], source: { id: "c", title: "Книга", url: null, kind: "book", reliability: "primary", year: 1999 } },
      { locator: null, supports: [], source: null },
    ];
    const s = mapSources(rows);
    expect(s.map((x) => x.id)).toEqual(["c", "b", "a"]);
    expect(s[1].locator).toBe("с. 12");
    expect(s[2].supports).toEqual([]);
    expect(s[2].author).toBeNull();
  });

  it("не массив — пусто", () => {
    expect(mapSources(null)).toEqual([]);
  });
});

describe("mapMarkImages", () => {
  it("схему и подсказку различаем по пути, реальные оттиски идут первыми", () => {
    const prefix = "marks/00000000-0000-4000-8000-000000000000/reliqua-";
    const diagram = { storage_path: prefix + "diagram-fab123abc456.png", source: "own_upload", sort_order: 0 };
    const book = { storage_path: "marks/abc/scan.png", source: "book", sort_order: 5 };
    expect(markGuide(diagram.storage_path)?.label).toBe("Схема клейма");
    expect(markGuide(prefix + "reading-123abc456def.png")?.label).toBe("По описанию");
    expect(markGuide("items/a/reliqua-diagram-fab123abc456.png")).toBeNull();
    expect(markGuide(null)).toBeNull();
    expect(mapMarkImages([diagram, book], [{ storage_path: "items/a/p.webp" }]).map(i => i.source))
      .toEqual(["item", "book", "own_upload"]);
    expect(toMarkSummary({ maker: { slug: "f" }, slug: "m", images: [diagram, book] })?.image_path)
      .toBe(book.storage_path);
  });

  it("сохраняет авторство музея и ставит схему после всех фотографий", () => {
    const diagram = {
      storage_path: "marks/00000000-0000-4000-8000-000000000000/reliqua-diagram-123abc456def.png",
      source: "own_upload",
    };
    const museum = {
      storage_path: "marks/a/museum.webp",
      source: "museum",
      author: "Музей",
      source_page_url: "https://museum.example/collection/1",
    };
    const images = mapMarkImages([diagram, museum], [
      { storage_path: "items/a/photo.webp" },
      { storage_path: museum.storage_path },
    ]);
    expect(images.map((image) => image.source)).toEqual(["item", "museum", "own_upload"]);
    expect(images[1]).toMatchObject(museum);
    expect(toMarkSummary({ maker: { slug: "f" }, slug: "m", images: [diagram, museum] })?.image_path)
      .toBe(museum.storage_path);
  });

  it("рисунок из книги остаётся «book» и идёт после своих, рядом с Commons", () => {
    const imgs = mapMarkImages(
      [
        { source: "book", storage_path: "marks/b.png", author: "W. Chaffers" },
        { source: "own_upload", storage_path: "marks/o.webp" },
      ],
      [],
    );
    expect(imgs.map((i) => i.source)).toEqual(["own_upload", "book"]);
  });

  it("свои фото раньше Commons, дубли убраны", () => {
    const imgs = mapMarkImages(
      [
        { source: "commons", storage_path: "marks/1.webp", author: "A" },
        { source: "own_upload", storage_path: "marks/2.webp" },
      ],
      [
        { storage_path: "items/x/3.webp", alt_ru: "Клеймо" },
        { storage_path: "marks/1.webp" },
      ],
    );
    expect(imgs.map((i) => i.source)).toEqual(["own_upload", "item", "commons"]);
    expect(imgs.map((i) => i.storage_path)).toEqual([
      "marks/2.webp",
      "items/x/3.webp",
      "marks/1.webp",
    ]);
    expect(imgs[2].author).toBe("A");
  });
});

describe("neighbors", () => {
  const m = (slug: string, year_from: number | null, name_ru = slug): MarkSummary => ({
    slug,
    maker_slug: "f",
    maker_name_ru: "F",
    country_code: null,
    name_ru,
    inscription_text: null,
    year_from,
    year_to: null,
    period_text: null,
    is_approximate: false,
    colors: [],
    mark_type: null,
    confidence: "low",
    image_path: null,
  });
  // Названия — кириллицей: в русской локали кириллица идёт раньше латиницы.
  const list = [m("c", null, "в"), m("b", 1900, "б"), m("a", 1800, "а"), m("d", 1900, "я")];

  it("соседи по годам, без года — в конце", () => {
    expect(neighbors(list, "b")).toEqual({ prev: list[2], next: list[3] });
    expect(neighbors(list, "a").prev).toBeNull();
    expect(neighbors(list, "c").next).toBeNull();
    expect(neighbors(list, "c").prev).toBe(list[3]);
  });

  it("неизвестный slug — оба null", () => {
    expect(neighbors(list, "zzz")).toEqual({ prev: null, next: null });
  });
});

describe("toMarkSummary", () => {
  it("строка PostgREST → краткая марка, первое фото по порядку", () => {
    const s = toMarkSummary({
      slug: "m",
      name_ru: "Марка",
      inscription_text: "Meissen",
      year_from: 1924,
      year_to: null,
      is_approximate: true,
      period_text: null,
      colors: ["blue", 5],
      mark_type: "underglaze",
      confidence: "high",
      maker: { slug: "meissen", name_ru: "Мейсен", country_code: "DE" },
      images: [
        { storage_path: "b.webp", sort_order: 2 },
        { storage_path: "a.webp", sort_order: 1 },
      ],
    });
    expect(s).toEqual({
      slug: "m",
      maker_slug: "meissen",
      maker_name_ru: "Мейсен",
      country_code: "DE",
      name_ru: "Марка",
      inscription_text: "Meissen",
      year_from: 1924,
      year_to: null,
      is_approximate: true,
      period_text: null,
      colors: ["blue"],
      mark_type: "underglaze",
      confidence: "high",
      image_path: "a.webp",
    });
  });

  it("без фабрики (скрыта RLS) или slug — null; мусорные тип и достоверность", () => {
    expect(toMarkSummary({ slug: "m", name_ru: "x", maker: null })).toBeNull();
    expect(toMarkSummary(null)).toBeNull();
    const s = toMarkSummary({ slug: "m", name_ru: "x", mark_type: "foo", confidence: "zzz", maker: { slug: "f", name_ru: "F" } });
    expect(s?.mark_type).toBeNull();
    expect(s?.confidence).toBe("low");
    expect(s?.colors).toEqual([]);
  });
});
