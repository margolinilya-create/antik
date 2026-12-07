import { describe, it, expect } from "vitest";
import {
  filtersToQuery,
  filtersToRpc,
  hasActiveFilters,
  PAGE_SIZE,
  parseMarkFilters,
} from "@/lib/reference/filters";

describe("parseMarkFilters", () => {
  it("строка запроса: обрезка и пусто", () => {
    expect(parseMarkFilters({ q: "  мейсен  " }).q).toBe("мейсен");
    expect(parseMarkFilters({ q: "я".repeat(500) }).q).toHaveLength(100);
    expect(parseMarkFilters({ q: "   " }).q).toBeUndefined();
  });

  it("массив — берём первое значение", () => {
    expect(parseMarkFilters({ color: ["blue", "red"] }).color).toBe("blue");
  });

  it("мусор игнорируется", () => {
    const f = parseMarkFilters({
      color: "pink",
      motif: "x",
      type: "foo",
      country: "atlantida",
      maker: "Bad Slug",
    });
    expect(f).toEqual({ page: 1 });
  });

  it("годы", () => {
    expect(parseMarkFilters({ year: "18x9" }).year).toBeUndefined();
    expect(parseMarkFilters({ year: "1890" }).year).toBe(1890);
    expect(parseMarkFilters({ year: "1200" }).year).toBeUndefined();
  });

  it("страница", () => {
    expect(parseMarkFilters({}).page).toBe(1);
    expect(parseMarkFilters({ page: "-3" }).page).toBe(1);
    expect(parseMarkFilters({ page: "abc" }).page).toBe(1);
    expect(parseMarkFilters({ page: "4" }).page).toBe(4);
  });

  it("допустимые значения проходят", () => {
    expect(
      parseMarkFilters({ country: "germaniya", maker: "meissen", type: "stamp", motif: "crown" }),
    ).toEqual({ country: "germaniya", maker: "meissen", type: "stamp", motif: "crown", page: 1 });
  });
});

describe("hasActiveFilters", () => {
  it("страница > 1 — тоже фильтр (noindex)", () => {
    expect(hasActiveFilters({ page: 2 })).toBe(true);
    expect(hasActiveFilters({ page: 1 })).toBe(false);
    expect(hasActiveFilters({ page: 1, q: "x" })).toBe(true);
  });
});

describe("filtersToRpc", () => {
  it("страна — кодом, страница — смещением", () => {
    expect(filtersToRpc({ page: 3, country: "germaniya" })).toEqual({
      country: "DE",
      limit: PAGE_SIZE,
      offset: 48,
    });
  });
});

describe("filtersToQuery", () => {
  it("собирает адрес без первой страницы", () => {
    expect(filtersToQuery({ page: 1 }, { color: "blue" })).toBe("?color=blue");
    expect(filtersToQuery({ page: 1 })).toBe("");
    expect(filtersToQuery({ page: 1, q: "a b" }, { page: 2 })).toBe("?q=a+b&page=2");
  });
});
