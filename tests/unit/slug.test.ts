import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  SLUG_ERROR,
  SLUG_MAX,
  SLUG_PATTERN,
  SLUG_TOO_LONG,
  normalizeSlug,
  parseSlugInput,
  slugField,
  slugFromTitle,
} from "@/lib/validation/slug";

describe("SLUG_PATTERN", () => {
  it.each(["vaza", "vaza-meisen", "a1-b2-c3", "1890"])("принимает %s", (s) => {
    expect(SLUG_PATTERN.test(s)).toBe(true);
  });
  it.each(["", "Vaza", "ваза", "vaza meisen", "a/b", "a/../b", "..", "-a", "a-", "a--b", "a_b", "a.b"])(
    "отклоняет %j",
    (s) => {
      expect(SLUG_PATTERN.test(s)).toBe(false);
    },
  );
  it("SLUG_MAX — 100", () => {
    expect(SLUG_MAX).toBe(100);
  });
});

describe("normalizeSlug", () => {
  it("кириллица, пробелы и регистр → латиница через дефис", () => {
    expect(normalizeSlug("Ваза Мейсен")).toBe("vaza-meisen");
    expect(normalizeSlug("  ВАЗА  ")).toBe("vaza");
    expect(normalizeSlug("Ёлка_Щука")).toBe("yolka-shchuka");
  });
  it("«/» и «..» не остаются в адресе", () => {
    expect(normalizeSlug("a/../b")).toBe("a-b");
    expect(normalizeSlug("qa-d-bad/../../admin")).toBe("qa-d-bad-admin");
    expect(normalizeSlug("..")).toBe("");
    expect(normalizeSlug("///")).toBe("");
  });
  it("латиница с диакритикой не теряет буквы", () => {
    expect(normalizeSlug("Über Émile")).toBe("uber-emile");
  });
  it("пунктуация и повторы дефисов схлопываются", () => {
    expect(normalizeSlug("Фаберже & Co.")).toBe("faberzhe-co");
    expect(normalizeSlug("--a---b--")).toBe("a-b");
  });
  it("результат всегда подходит под SLUG_PATTERN или пуст", () => {
    for (const s of ["Самовар жаровой, Тула", "  Чайная   пара!!! ", "Imperial Porcelain", "№ 5 / 1890-е"]) {
      const out = normalizeSlug(s);
      expect(out === "" || SLUG_PATTERN.test(out), `${s} → ${out}`).toBe(true);
    }
  });
});

describe("parseSlugInput — адрес, введённый владельцем", () => {
  it("пусто или пробелы → null (адрес возьмут из названия)", () => {
    expect(parseSlugInput("")).toEqual({ slug: null });
    expect(parseSlugInput("   ")).toEqual({ slug: null });
    expect(parseSlugInput(null)).toEqual({ slug: null });
    expect(parseSlugInput(undefined)).toEqual({ slug: null });
  });
  it("кириллица нормализуется", () => {
    expect(parseSlugInput("Ваза Мейсен")).toEqual({ slug: "vaza-meisen" });
  });
  it("одни знаки без букв и цифр — ошибка, а не пустой адрес", () => {
    expect(parseSlugInput("///")).toEqual({ error: SLUG_ERROR });
    expect(parseSlugInput("..")).toEqual({ error: SLUG_ERROR });
  });
  it("длиннее SLUG_MAX — ошибка", () => {
    expect(parseSlugInput("a".repeat(SLUG_MAX))).toEqual({ slug: "a".repeat(SLUG_MAX) });
    expect(parseSlugInput("a".repeat(SLUG_MAX + 1))).toEqual({ error: SLUG_TOO_LONG });
  });
  it("тексты ошибок — по-русски", () => {
    expect(SLUG_ERROR).toBe("Адрес (slug): только латинские буквы, цифры и дефисы");
    expect(SLUG_TOO_LONG).toBe("Адрес (slug): не длиннее 100 символов");
  });
});

describe("slugFromTitle — адрес из названия", () => {
  it("транслитерация", () => {
    expect(slugFromTitle("Клейма на серебре")).toBe("kleima-na-serebre");
  });
  it("длинное название обрезается по границе слова до SLUG_MAX", () => {
    const s = slugFromTitle("Очень длинное название предмета ".repeat(10));
    expect(s.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(SLUG_PATTERN.test(s)).toBe(true);
    expect(s.startsWith("ochen-dlinnoe-nazvanie-predmeta")).toBe(true);
  });
  it("одно слово длиннее SLUG_MAX — режется по длине", () => {
    const s = slugFromTitle("б".repeat(150));
    expect(s.length).toBe(SLUG_MAX);
    expect(SLUG_PATTERN.test(s)).toBe(true);
  });
  it("в названии нет ни буквы, ни цифры — пусто", () => {
    expect(slugFromTitle("— … —")).toBe("");
  });
});

describe("slugField — поле Zod", () => {
  const schema = z.object({ slug: slugField });
  it("пусто → null, кириллица → латиница", () => {
    expect(schema.parse({ slug: "" })).toEqual({ slug: null });
    expect(schema.parse({})).toEqual({ slug: null });
    expect(schema.parse({ slug: "Ваза Мейсен" })).toEqual({ slug: "vaza-meisen" });
  });
  it("ошибка — у поля slug, по-русски", () => {
    const r = schema.safeParse({ slug: "///" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]).toMatchObject({ path: ["slug"], message: SLUG_ERROR });
  });
});
