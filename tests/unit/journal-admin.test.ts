import { describe, expect, it } from "vitest";
import { journalPaths, nextPublishedAt, JOURNAL_SLUG } from "@/lib/admin/journal";
import { journalSchema } from "@/lib/validation/journal";
import { SLUG_PATTERN } from "@/lib/validation/slug";
import { journalSaveErrorMessage } from "@/lib/admin/errors";

const NOW = new Date("2026-12-06T10:00:00Z");

describe("nextPublishedAt", () => {
  it("первая публикация — сейчас", () => {
    expect(nextPublishedAt(true, null, NOW)).toBe("2026-12-06T10:00:00.000Z");
  });
  it("правка опубликованной не сдвигает дату", () => {
    expect(nextPublishedAt(true, "2026-01-01T00:00:00Z", NOW)).toBe("2026-01-01T00:00:00Z");
  });
  it("снять с публикации — null", () => {
    expect(nextPublishedAt(false, "2026-01-01T00:00:00Z", NOW)).toBeNull();
  });
});

describe("journalPaths", () => {
  it("черновик, который не был опубликован: ни ревалидации, ни IndexNow", () => {
    expect(journalPaths({ slug: "a", oldSlug: null, wasPublished: false, isPublished: false })).toEqual({
      revalidate: [],
      ping: [],
    });
  });
  it("публикация: лента, главная, sitemap, статья; IndexNow — лента и статья", () => {
    const p = journalPaths({ slug: "a", oldSlug: "a", wasPublished: false, isPublished: true });
    expect(p.revalidate).toEqual([
      "/journal", "/", "/sitemap.xml", "/collectors", "/(storefront)/maker/[slug]",
      "/(storefront)/marki/[maker]", "/(storefront)/marki/[maker]/[mark]",
      "/(storefront)/journal/[slug]", "/(storefront)/slovar/[term]", "/journal/a",
    ]);
    expect(p.ping).toEqual(["/journal", "/journal/a"]);
  });
  it("переименование опубликованной: и новый, и старый адрес (старый теперь 308)", () => {
    const p = journalPaths({ slug: "b", oldSlug: "a", wasPublished: true, isPublished: true });
    expect(p.revalidate).toEqual(expect.arrayContaining(["/journal/a", "/journal/b"]));
    expect(p.ping).toEqual(["/journal", "/journal/b", "/journal/a"]);
  });
  it("снятие с публикации тоже ревалидирует: страница должна стать 404", () => {
    const p = journalPaths({ slug: "a", oldSlug: "a", wasPublished: true, isPublished: false });
    expect(p.revalidate).toContain("/journal/a");
    expect(p.ping).toContain("/journal/a");
  });
});

describe("journalSchema", () => {
  const base = { title_ru: "Клейма на серебре", slug: "", excerpt_ru: "", body_ru: "", seo_title: "", seo_description: "", is_featured: false, publish: false };

  it("пустые строки → null, slug необязателен", () => {
    const r = journalSchema.parse(base);
    expect(r).toMatchObject({ slug: null, excerpt_ru: null, body_ru: null, seo_title: null });
  });
  it("slug — общее правило адреса (lib/validation/slug.ts): кириллица нормализуется, мусор отклоняется", () => {
    expect(JOURNAL_SLUG.test("kleyma-na-serebre-2")).toBe(true);
    expect(JOURNAL_SLUG).toBe(SLUG_PATTERN);
    expect(journalSchema.parse({ ...base, slug: "Клейма" }).slug).toBe("kleima");
    expect(journalSchema.parse({ ...base, slug: "-a" }).slug).toBe("a");
    expect(journalSchema.safeParse({ ...base, slug: "///" }).success).toBe(false);
    expect(journalSchema.safeParse({ ...base, slug: "a".repeat(101) }).success).toBe(false);
  });
  it("заголовок обязателен", () => {
    const r = journalSchema.safeParse({ ...base, title_ru: " " });
    expect(r.success).toBe(false);
  });
});

describe("journalSaveErrorMessage", () => {
  it("23505 — адрес занят", () => {
    expect(journalSaveErrorMessage("23505")).toMatch(/адрес/);
    expect(journalSaveErrorMessage(undefined)).toBe("Сбой сервера — статья не сохранена. Попробуйте ещё раз.");
  });
});
