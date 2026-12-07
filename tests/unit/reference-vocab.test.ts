import { describe, it, expect } from "vitest";
import { COUNTRIES, countryByCode, countryBySlug } from "@/lib/reference/countries";
import { isColor, isMarkType, isMotif, CONFIDENCE, MARK_TYPES } from "@/lib/reference/vocab";
import { SLUG_PATTERN } from "@/lib/validation/slug";

describe("страны справочника", () => {
  it("находит страну по slug и по коду", () => {
    expect(countryBySlug("germaniya")?.code).toBe("DE");
    expect(countryByCode("DE")?.adjective_gen).toBe("немецкого");
  });

  it("неизвестное — null", () => {
    expect(countryByCode("XX")).toBeNull();
    expect(countryBySlug("atlantida")).toBeNull();
    expect(countryBySlug("constructor")).toBeNull();
  });

  it("slug и коды уникальны и по правилам", () => {
    const slugs = COUNTRIES.map((c) => c.slug);
    const codes = COUNTRIES.map((c) => c.code);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(codes).size).toBe(codes.length);
    for (const c of COUNTRIES) {
      expect(c.slug).toMatch(SLUG_PATTERN);
      expect(c.code).toMatch(/^[A-Z]{2}$/);
    }
  });
});

describe("словари марок", () => {
  it("проверяет цвета без прототипа", () => {
    expect(isColor("blue")).toBe(true);
    expect(isColor("<script>")).toBe(false);
    expect(isColor("constructor")).toBe(false);
  });

  it("проверяет типы и мотивы", () => {
    expect(isMarkType("stamp")).toBe(true);
    expect(isMarkType("foo")).toBe(false);
    expect(isMotif("crossed_swords")).toBe(true);
    expect(isMotif("toString")).toBe(false);
  });

  it("подписи достоверности и типов — по-русски", () => {
    expect(CONFIDENCE.high.label).toBe("Высокая");
    expect(MARK_TYPES.underglaze).toBeTruthy();
  });
});
