import { describe, expect, it } from "vitest";
import { findSignatures, roleFilter, type RoleFilter } from "@/lib/knowledge/signatures";
import { publicSignatures } from "@/lib/knowledge/signature-index";
import { samples, testRecords } from "../fixtures/signatures";

describe("поиск подписей", () => {
  it.each<[string, RoleFilter, string[]]>([
    [" дарЕ ", "all", ["vase"]],
    ["DARE", "all", ["vase"]],
    ["Daré / pinx.", "paint", ["vase"]],
    ["pinx", "all", ["vase"]],
    ["G. Daré", "all", []],
    ["N. Berg", "all", []],
    ["[?].", "all", []],
    ["Штайн", "model", ["model"]],
    ["stein", "paint", []],
    ["L.D.Stein", "all", ["model"]],
    ["скульптор", "all", ["model"]],
    ["1801", "painting", ["oil"]],
    ["AB", "all", ["oil", "plate"]],
    ["A. B.", "painting", ["oil"]],
    ["AB", "paint", ["plate"]],
    ["AB", "model", []],
    ["Бер", "all", ["oil"]],
    ["", "paint", ["vase", "plate"]],
    ["", "all", ["vase", "model", "oil", "plate"]],
    ["pinx учебная", "all", []],
    ["A", "all", ["plate"]],
  ])("%s · %s", (query, role, ids) => {
    expect(findSignatures(samples, query, role).map((row) => row.id)).toEqual(ids);
  });

  it("не принимает унаследованные поля объекта за роли", () => {
    expect(roleFilter("constructor")).toBe("all");
    expect(roleFilter("model")).toBe("model");
  });
});

describe("отбор подписей до выдачи и передачи в браузер", () => {
  it("проверяет и публикацию, и атрибуцию, и права на оба снимка", () => {
    const [valid] = testRecords;
    const s = valid.signature;
    expect(publicSignatures([
      { ...valid, status: "draft" },
      { ...valid, status: "review" },
      { ...valid, reviewed: false },
      { ...valid, signature: { ...s, reading: "  " } },
      { ...valid, signature: { ...s, source: { ...s.source, url: "" } } },
      { ...valid, signature: { ...s, overview: null } },
      { ...valid, signature: { ...s, detail: { ...s.detail!, rights: "pending" } } },
      valid,
    ])).toEqual([{ ...s, itemId: null, articleId: null }]);
  });
});
