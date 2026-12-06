import { describe, expect, it } from "vitest";
import { pathsForWebhook, secretsEqual, webhookSchema } from "@/lib/revalidate/webhook";

const upd = (table: string, record: object | null, old_record: object | null = null) =>
  webhookSchema.parse({ type: "UPDATE", table, schema: "public", record, old_record });

describe("pathsForWebhook", () => {
  it("предмет: главная, каталог, sitemap, лендинги и оба адреса при смене slug", () => {
    const paths = pathsForWebhook(upd("items", { slug: "novyj" }, { slug: "staryj" }));
    expect(paths).toEqual(
      expect.arrayContaining([
        "/", "/catalog", "/sitemap.xml",
        "/item/novyj", "/item/staryj",
        "/category/[slug]", "/era/[slug]", "/maker/[slug]",
      ]),
    );
  });

  it("статья журнала: /journal и её адрес", () => {
    expect(pathsForWebhook(upd("journal_posts", { slug: "kak" }))).toEqual(
      expect.arrayContaining(["/journal", "/journal/kak"]),
    );
  });

  it("удаление: адрес берётся из old_record", () => {
    const p = webhookSchema.parse({ type: "DELETE", table: "makers", record: null, old_record: { slug: "meissen" } });
    expect(pathsForWebhook(p)).toEqual(expect.arrayContaining(["/maker/meissen", "/brands"]));
  });

  it("неизвестная таблица и мусорный slug ничего не ревалидируют", () => {
    expect(pathsForWebhook(upd("inquiries", { slug: "x" }))).toEqual([]);
    expect(pathsForWebhook(upd("items", { slug: "../admin" }))).not.toContain("/item/../admin");
  });
});

describe("secretsEqual", () => {
  it("сравнивает строки", () => {
    expect(secretsEqual("abc", "abc")).toBe(true);
    expect(secretsEqual("abc", "abd")).toBe(false);
    expect(secretsEqual("abc", "abcd")).toBe(false);
    expect(secretsEqual("", "")).toBe(false);
  });
});
