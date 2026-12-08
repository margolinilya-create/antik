import { describe, expect, it } from "vitest";
import {
  buildGlossarySql,
  buildSql,
  sqlLiteral,
  validateCluesFile,
  validateGlossaryFile,
  validateMakerFile,
} from "../../scripts/reference-content-lib.mjs";

const src = (key: string, url: string, extra: Record<string, unknown> = {}) => ({
  key,
  title: `Источник ${key}`,
  author: null,
  year: null,
  publisher: null,
  url,
  kind: "museum",
  reliability: "authoritative",
  ...extra,
});
const link = (source: string, supports = ["years", "description"]) => ({
  source,
  locator: "раздел «Марка»",
  supports,
  quote: "Crossed swords mark, 1763–1774",
});
const DESC = "Описание марки своими словами. ".repeat(12);

function maker(over: Record<string, unknown> = {}) {
  return {
    maker: {
      slug: "meissen",
      name_ru: "Мейсен",
      name_original: "Meissen",
      kind: "factory",
      country_code: "DE",
      city: "Мейсен",
      active_from: 1710,
      active_to: null,
    },
    history_ru: "## Основание\nТекст.",
    history_sources: [link("met", ["history"])],
    sources: [src("met", "https://www.metmuseum.org/a"), src("va", "https://collections.vam.ac.uk/b")],
    marks: [
      {
        slug: "mechi-s-tochkoy-1763-1774",
        name_ru: "Мечи с точкой",
        inscription_text: null,
        inscription_translation_ru: null,
        inscription_translit: null,
        mark_type: "underglaze",
        colors: ["cobalt"],
        motifs: ["crossed_swords"],
        year_from: 1763,
        year_to: 1774,
        is_approximate: false,
        period_text: null,
        confidence: "high",
        placement_ru: null,
        description_ru: DESC,
        dating_ru: null,
        fakes_ru: null,
        confusions_ru: null,
        notes_ru: null,
        sort_order: 10,
        sources: [link("met"), link("va")],
        clues: [],
        verification: "Годы совпали у двух музеев.",
      },
    ],
    commons_candidates: [],
    ...over,
  };
}
const markOf = (f: ReturnType<typeof maker>) => f.marks[0] as Record<string, unknown>;

describe("validateMakerFile", () => {
  it("корректный файл — без ошибок", () => {
    const r = validateMakerFile(maker());
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("годы марки вне жизни фабрики и перевёрнутые годы — ошибки", () => {
    const f = maker();
    Object.assign(markOf(f), { year_from: 1700, year_to: 1690 });
    const { errors } = validateMakerFile(f);
    expect(errors.join("\n")).toMatch(/раньше основания/);
    expect(errors.join("\n")).toMatch(/year_from > year_to/);
  });

  it("марка без источника и годы без источника, подтверждающего годы, — ошибки", () => {
    const f = maker();
    markOf(f).sources = [];
    expect(validateMakerFile(f).errors.join("\n")).toMatch(/нет источников/);
    const g = maker();
    markOf(g).sources = [link("met", ["description"]), link("va", ["description"])];
    expect(validateMakerFile(g).errors.join("\n")).toMatch(/годы не подтверждены/);
  });

  it("high требует двух независимых источников по годам (разные сайты)", () => {
    const f = maker({ sources: [src("met", "https://www.metmuseum.org/a"), src("met2", "https://www.metmuseum.org/b")] });
    markOf(f).sources = [link("met"), link("met2")];
    expect(validateMakerFile(f).errors.join("\n")).toMatch(/high.*независим/);
  });

  it("словари, slug, ссылка на неизвестный источник, длинная цитата, не-http URL", () => {
    const f = maker({ sources: [src("met", "javascript:alert(1)"), src("va", "https://collections.vam.ac.uk/b")] });
    Object.assign(markOf(f), {
      slug: "Мечи",
      colors: ["teal"],
      motifs: ["dragon"],
      mark_type: "painted",
      sources: [{ ...link("met"), quote: "x".repeat(301) }, link("nope")],
    });
    const e = validateMakerFile(f).errors.join("\n");
    expect(e).toMatch(/slug/);
    expect(e).toMatch(/teal/);
    expect(e).toMatch(/dragon/);
    expect(e).toMatch(/painted/);
    expect(e).toMatch(/nope/);
    expect(e).toMatch(/цитата/);
    expect(e).toMatch(/url/);
  });

  it("неизвестная надпись (clues) — ошибка, если передан список надписей", () => {
    const f = maker();
    markOf(f).clues = ["made-in-mars"];
    expect(validateMakerFile(f, { clueSlugs: new Set(["bavaria"]) }).errors.join("\n")).toMatch(/made-in-mars/);
  });

  it("короткое описание — предупреждение (марка будет закрыта от индекса), не ошибка", () => {
    const f = maker();
    markOf(f).description_ru = "Коротко.";
    const r = validateMakerFile(f);
    expect(r.errors).toEqual([]);
    expect(r.warnings.join("\n")).toMatch(/300/);
  });

  it("лицензия кандидата Commons — только свободная", () => {
    const f = maker({
      commons_candidates: [
        { mark_slug: "mechi-s-tochkoy-1763-1774", file_page_url: "https://commons.wikimedia.org/wiki/File:X.jpg", author: "A", license: "All rights reserved", license_url: null },
      ],
    });
    expect(validateMakerFile(f).errors.join("\n")).toMatch(/лицензия/);
  });
});

describe("validateCluesFile", () => {
  it("надпись: источник, годы, slug", () => {
    const ok = {
      sources: [src("a", "https://a.example/x"), src("b", "https://b.example/y")],
      clues: [
        { slug: "bavaria", phrase: "Bavaria", year_from: 1871, year_to: null, confidence: "high", explanation_ru: DESC, sort_order: 10, sources: [link("a", ["dating"]), link("b", ["dating"])], verification: null },
      ],
    };
    expect(validateCluesFile(ok).errors).toEqual([]);
    const bad = structuredClone(ok);
    bad.clues[0].sources = [];
    bad.clues.push({ ...bad.clues[0], slug: "bavaria" });
    const e = validateCluesFile(bad).errors.join("\n");
    expect(e).toMatch(/нет источников/);
    expect(e).toMatch(/повторяется/);
  });
});

describe("sqlLiteral", () => {
  it("кавычки удваиваются, null и массивы", () => {
    expect(sqlLiteral("д'Артаньян")).toBe("'д''Артаньян'");
    expect(sqlLiteral(null)).toBe("null");
    expect(sqlLiteral(1763)).toBe("1763");
    expect(sqlLiteral(["a", "b'"])).toBe("array['a', 'b''']::text[]");
    expect(sqlLiteral([])).toBe("'{}'::text[]");
  });
});

describe("buildSql", () => {
  const sql = buildSql({ makers: [{ file: "de/meissen.json", data: maker() }], clues: { sources: [], clues: [] } });

  it("только статус review и ничего не публикует", () => {
    expect(sql).toMatch(/'review'::reference_status/);
    expect(sql).not.toMatch(/'published'/);
    expect(sql).not.toMatch(/reference_status\s*=/);
  });

  it("не перетирает правки владельца: on conflict do nothing и coalesce для полей фабрики", () => {
    expect(sql).toMatch(/insert into marks[\s\S]*on conflict \(maker_id, slug\) do nothing/);
    expect(sql).toMatch(/country_code = coalesce\(country_code, 'DE'\)/);
    expect(sql).toMatch(/insert into maker_reference_texts[\s\S]*on conflict \(maker_id\) do nothing/);
    expect(sql).not.toMatch(/\bdelete\b/i);
    expect(sql).not.toMatch(/\bdo update\b/i);
  });

  it("новая фабрика — без показа в галерее; источники без дублей по url", () => {
    expect(sql).toMatch(/insert into makers[\s\S]*false\)\s*on conflict \(slug\) do nothing/);
    expect(sql).toMatch(/where not exists \(select 1 from reference_sources where url = 'https:\/\/www\.metmuseum\.org\/a'\)/);
  });

  it("цитаты и итог проверки — в приватную заметку марки", () => {
    expect(sql).toMatch(/insert into mark_private_notes[\s\S]*Crossed swords mark, 1763–1774/);
    expect(sql).toMatch(/Годы совпали у двух музеев/);
  });

  it("одна транзакция", () => {
    expect(sql.trim().startsWith("begin;")).toBe(true);
    expect(sql.trim().endsWith("commit;")).toBe(true);
  });
});

describe("повторные ссылки и годы вне жизни фабрики", () => {
  it("один источник несколько раз — не ошибка; в SQL одна строка mark_sources с объединёнными supports", () => {
    const f = maker();
    markOf(f).sources = [
      { source: "met", locator: "стр. 1", supports: ["years"], quote: "цитата один" },
      { source: "met", locator: "стр. 2", supports: ["description"], quote: "цитата два" },
      link("va"),
    ];
    expect(validateMakerFile(f).errors).toEqual([]);
    const sql = buildSql({ makers: [{ file: "x.json", data: f }], clues: null });
    const markSt = linkStatements(sql).find((st) => st.includes("insert into mark_sources"))!;
    const sourcesPart = markSt.slice(markSt.indexOf("insert into mark_sources"), markSt.indexOf("insert into mark_private_notes"));
    expect(sourcesPart.match(/metmuseum/g)).toHaveLength(1);
    expect(sourcesPart).toContain("'стр. 1; стр. 2'");
    expect(sourcesPart).toContain("array['years', 'description']::text[]");
    expect(sql).toContain("цитата один");
    expect(sql).toContain("цитата два");
  });

  it("годы вне жизни фабрики допустимы только с объяснением outside_active_years", () => {
    const f = maker();
    Object.assign(markOf(f), { year_from: 1700, year_to: 1709 });
    expect(validateMakerFile(f).errors.join("\n")).toMatch(/раньше основания/);
    markOf(f).outside_active_years = "Марка предшественника фабрики.";
    expect(validateMakerFile(f).errors).toEqual([]);
    markOf(f).outside_active_years = "  ";
    expect(validateMakerFile(f).errors.join("\n")).toMatch(/outside_active_years/);
  });
});


const glossary = () => ({
  sources: [src("bre", "https://bigenc.ru/c/biskvit"), src("vam", "https://www.vam.ac.uk/glossary")],
  terms: [
    {
      slug: "biskvit",
      term_ru: "Бисквит",
      term_original: "biscuit",
      short_def_ru: "Неглазурованный фарфор после обжига.",
      body_ru: "Текст термина своими словами. ".repeat(12),
      material_slug: "farfor",
      technique_slug: null,
      sort_order: 0,
      sources: [
        { source: "bre", locator: "статья", supports: ["definition"], quote: "Бисквит — неглазурованный фарфор." },
        { source: "vam", locator: "Biscuit", supports: ["identification"], quote: "Unglazed porcelain." },
      ],
      related: [] as string[],
    },
  ],
});
const LOOKUPS = { materials: new Set(["farfor"]), techniques: new Set(["emal", "ruchnaya-rospis"]) };

describe("validateGlossaryFile", () => {
  it("правильный файл — без ошибок", () => {
    expect(validateGlossaryFile(glossary(), LOOKUPS)).toEqual({ errors: [], warnings: [] });
  });
  it("slug, термин, краткое определение, материал и техника — по правилам", () => {
    const g = glossary();
    Object.assign(g.terms[0], {
      slug: "Бисквит",
      term_ru: " ",
      short_def_ru: "о".repeat(301),
      material_slug: "steklo",
      technique_slug: "lityo",
    });
    const errors = validateGlossaryFile(g, LOOKUPS).errors.join("\n");
    expect(errors).toMatch(/slug/);
    expect(errors).toMatch(/term_ru/);
    expect(errors).toMatch(/short_def_ru/);
    expect(errors).toMatch(/материал «steklo»/);
    expect(errors).toMatch(/техника «lityo»/);
  });
  it("без источников — ошибка; повтор slug — ошибка; неизвестная связь — ошибка", () => {
    const g = glossary();
    g.terms.push({ ...g.terms[0], sources: [], related: ["net-takogo"] });
    const errors = validateGlossaryFile(g, LOOKUPS).errors.join("\n");
    expect(errors).toMatch(/нет источников/);
    expect(errors).toMatch(/slug повторяется/);
    expect(errors).toMatch(/related «net-takogo»/);
  });
  it("короткий текст — предупреждение (термин закрыт от индекса), не ошибка", () => {
    const g = glossary();
    g.terms[0].body_ru = "Коротко.";
    const r = validateGlossaryFile(g, LOOKUPS);
    expect(r.errors).toEqual([]);
    expect(r.warnings.join("\n")).toMatch(/закрыт от индекса/);
  });
});

describe("buildGlossarySql", () => {
  const sql = buildGlossarySql(glossary());
  it("термин — со статусом review, без перезаписи правок владельца", () => {
    expect(sql).toContain("insert into glossary_terms");
    expect(sql).toContain("'review'::reference_status");
    expect(sql).toMatch(/on conflict \(slug\) do nothing\s+returning id/);
    expect(sql).not.toMatch(/\bupdate\b|\bdelete\b/i);
  });
  it("материал и техника — по slug, источники — по url, без дублей", () => {
    expect(sql).toContain("(select id from materials where slug = 'farfor')");
    expect(sql).toContain("where not exists (select 1 from reference_sources where url = 'https://bigenc.ru/c/biskvit')");
    expect(sql).toMatch(/insert into glossary_sources[\s\S]*on conflict \(term_id, source_id\) do nothing;/);
  });
  it("одной транзакцией с lock_timeout", () => {
    expect(sql.startsWith("begin;")).toBe(true);
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(sql.trimEnd().endsWith("commit;")).toBe(true);
  });
});

describe("контент в репозитории", () => {
  it("supabase/content проходит проверку (node scripts/build-reference-content.mjs --check)", async () => {
    const { execFileSync } = await import("node:child_process");
    expect(() =>
      execFileSync(process.execPath, ["scripts/build-reference-content.mjs", "--check"], { stdio: "pipe" }),
    ).not.toThrow();
  });
});

// Повторный прогон не должен возвращать связи, которые владелец убрал в админке: связи, надписи и заметка
// пишутся в одном операторе со вставкой самой записи и только из её `returning` — если запись уже была,
// ничего не пишется.
const LINK_TABLES = ["mark_sources", "mark_dating_clues", "mark_private_notes", "maker_sources", "clue_sources", "glossary_sources"];
function linkStatements(sql: string) {
  return sql.split(/;\n/).filter((st) => LINK_TABLES.some((t) => st.includes(`insert into ${t}`)));
}

describe("повторный прогон не воскрешает убранные владельцем связи", () => {
  const clues = {
    sources: [src("a", "https://a.example/1"), src("b", "https://b.example/2")],
    clues: [
      { slug: "bavaria", phrase: "Bavaria", year_from: 1871, year_to: null, confidence: "high", explanation_ru: DESC, sort_order: 10, sources: [link("a", ["dating"]), link("b", ["dating"])], verification: null },
    ],
  };
  const f = maker();
  markOf(f).clues = ["bavaria"];
  const sql = buildSql({ makers: [{ file: "de/meissen.json", data: f }], clues });
  const gsql = buildGlossarySql(glossary());

  it("каждая связь — в одном операторе со вставкой своей записи и читает только её returning", () => {
    const links = [...linkStatements(sql), ...linkStatements(gsql)];
    expect(links.length).toBeGreaterThan(0);
    for (const st of links) {
      expect(st.trimStart()).toMatch(/^(--[^\n]*\n+)*with ins as \(/);
      expect(st).toMatch(/on conflict[^;]*do nothing\s+returning/);
      expect(st).toMatch(/from ins\b/);
    }
  });

  it("покрыты все виды связей: источники марки, надписи, источники и история фабрики", () => {
    const all = [...linkStatements(sql), ...linkStatements(gsql)].join("\n");
    for (const t of ["mark_sources", "mark_dating_clues", "mark_private_notes", "maker_sources", "clue_sources", "glossary_sources"])
      expect(all).toContain(`insert into ${t}`);
  });
});
