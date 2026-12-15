import { describe, expect, it } from "vitest";
import { indexNowEnabled, indexNowPayload } from "@/lib/indexnow";

describe("indexNowEnabled", () => {
  const key = "a1b2c3d4e5f6a7b8";
  it("только прод, https, свой домен и валидный ключ", () => {
    expect(indexNowEnabled("https://reliqua.ru", key, "production")).toBe(true);
    expect(indexNowEnabled("https://foreign.example", key, "production")).toBe(false);
    expect(indexNowEnabled("https://reliqua.ru", key, "preview")).toBe(false);
    expect(indexNowEnabled("https://antik-one.vercel.app", key, "production")).toBe(false);
    expect(indexNowEnabled("http://localhost:3000", key, "production")).toBe(false);
    expect(indexNowEnabled("https://reliqua.ru", undefined, "production")).toBe(false);
    expect(indexNowEnabled("https://reliqua.ru", "short", "production")).toBe(false);
  });
});

describe("indexNowPayload", () => {
  it("абсолютные адреса без дублей и ключ на этом хосте", () => {
    expect(indexNowPayload("https://reliqua.ru/", "a1b2c3d4e5f6a7b8", ["/item/a", "/item/a", "/catalog"])).toEqual({
      host: "reliqua.ru",
      key: "a1b2c3d4e5f6a7b8",
      keyLocation: "https://reliqua.ru/indexnow-key.txt",
      urlList: ["https://reliqua.ru/item/a", "https://reliqua.ru/catalog"],
    });
  });

  it("шаблоны [slug] и sitemap не отправляются", () => {
    const p = indexNowPayload("https://reliqua.ru", "a1b2c3d4e5f6a7b8", ["/category/[slug]", "/sitemap.xml", "/"]);
    expect(p.urlList).toEqual(["https://reliqua.ru/"]);
  });
});
