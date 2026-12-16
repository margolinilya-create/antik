import { existsSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { layoutsForWebhook, pathsForWebhook, secretsEqual, webhookSchema } from "@/lib/revalidate/webhook";

/** Аргументы timingSafeEqual — чтобы видеть, что сравниваются дайджесты, а не сами строки. */
const compared = vi.hoisted(() => [] as [Buffer, Buffer][]);
vi.mock("node:crypto", async (importOriginal) => {
  const orig = await importOriginal<typeof import("node:crypto")>();
  return {
    ...orig,
    timingSafeEqual: (a: Buffer, b: Buffer) => {
      compared.push([a, b]);
      return orig.timingSafeEqual(a, b);
    },
  };
});

const upd = (table: string, record: object | null, old_record: object | null = null) =>
  webhookSchema.parse({ type: "UPDATE", table, schema: "public", record, old_record });

describe("pathsForWebhook", () => {
  it("предмет: главная, каталог, sitemap, лендинги и оба адреса при смене slug", () => {
    const paths = pathsForWebhook(upd("items", { slug: "novyj" }, { slug: "staryj" }));
    expect(paths).toEqual(
      expect.arrayContaining([
        "/", "/catalog", "/sections", "/sitemap.xml",
        "/item/novyj", "/item/staryj",
        "/(storefront)/category/[slug]", "/(storefront)/era/[slug]", "/(storefront)/maker/[slug]",
      ]),
    );
  });

  it("шаблоны [slug] указывают на настоящие файлы страниц (с route group)", () => {
    const templates = ["items", "makers", "marks", "dating_clues"]
      .flatMap((t) => pathsForWebhook(upd(t, { slug: "x" })))
      .filter((p) => p.includes("["));
    expect(templates.length).toBeGreaterThan(0);
    for (const t of templates) {
      expect(existsSync(path.resolve(__dirname, "../../app", `.${t}`, "page.tsx")), t).toBe(true);
    }
  });

  it("таблицы связей справочника: хаб, sitemap и шаблоны (у строк нет своего slug)", () => {
    const FACTORY = "/(storefront)/marki/[maker]";
    const MARK = "/(storefront)/marki/[maker]/[mark]";
    const CLUE = "/(storefront)/marki/priznaki/[slug]";
    const expectations: Record<string, string[]> = {
      mark_images: [MARK, FACTORY],
      mark_sources: [MARK],
      mark_dating_clues: [MARK, CLUE, "/marki/priznaki"],
      item_marks: [MARK, FACTORY, "/(storefront)/item/[slug]", "/(storefront)/maker/[slug]"],
      maker_relations: [FACTORY],
      maker_reference_texts: [FACTORY],
      maker_sources: [FACTORY],
      clue_sources: [CLUE],
      reference_sources: [MARK, FACTORY, CLUE],
    };
    for (const [table, extra] of Object.entries(expectations)) {
      const paths = pathsForWebhook(upd(table, { slug: "x" }));
      expect(paths, table).toEqual(expect.arrayContaining(["/marki", "/sitemap.xml", ...extra]));
      expect(paths, table).not.toContain("/x");
      for (const t of paths.filter((p) => p.includes("["))) {
        expect(existsSync(path.resolve(__dirname, "../../app", `.${t}`, "page.tsx")), t).toBe(true);
      }
    }
  });

  it("статья журнала: /journal и её адрес", () => {
    expect(pathsForWebhook(upd("journal_posts", { slug: "kak" }))).toEqual(
      expect.arrayContaining(["/journal", "/journal/kak"]),
    );
  });

  it("удаление: адрес берётся из old_record", () => {
    const p = webhookSchema.parse({ type: "DELETE", table: "makers", record: null, old_record: { slug: "meissen" } });
    expect(pathsForWebhook(p)).toEqual(expect.arrayContaining([
      "/maker/meissen", "/brands", "/(storefront)/category/[slug]", "/(storefront)/item/[slug]",
    ]));
  });

  it("марка: хаб /marki, sitemap и шаблоны страниц фабрики, марки и страны (адрес марки — через фабрику)", () => {
    const paths = pathsForWebhook(upd("marks", { slug: "mechi" }));
    expect(paths).toEqual(
      expect.arrayContaining([
        "/marki", "/sitemap.xml",
        "/(storefront)/marki/[maker]", "/(storefront)/marki/[maker]/[mark]", "/(storefront)/marki/strana/[country]",
        // Название марки — в «Клейме» карточки предмета и в «Марках и клеймах» у бренда.
        "/(storefront)/item/[slug]", "/(storefront)/maker/[slug]",
      ]),
    );
    // Марка не живёт по адресу /<slug> и не показывается в каталоге.
    expect(paths).not.toContain("/mechi");
    expect(paths).not.toContain("/catalog");
  });

  it("датирующая надпись: список, её адрес (оба при смене slug) и шаблон марки", () => {
    const paths = pathsForWebhook(upd("dating_clues", { slug: "bavaria" }, { slug: "bavariya" }));
    expect(paths).toEqual(
      expect.arrayContaining([
        "/marki/priznaki", "/marki/priznaki/bavaria", "/marki/priznaki/bavariya",
        "/sitemap.xml", "/(storefront)/marki/[maker]/[mark]",
      ]),
    );
  });

  it("мастер: и коммерческая страница, и справочник фабрики", () => {
    expect(pathsForWebhook(upd("makers", { slug: "meissen" }))).toEqual(
      expect.arrayContaining(["/maker/meissen", "/brands", "/marki", "/(storefront)/marki/[maker]"]),
    );
  });

  it("неизвестная таблица и мусорный slug ничего не ревалидируют", () => {
    expect(pathsForWebhook(upd("inquiries", { slug: "x" }))).toEqual([]);
    expect(pathsForWebhook(upd("items", { slug: "../admin" }))).not.toContain("/item/../admin");
  });

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty"])(
    "таблица «%s» из прототипа объекта — пустой список, без исключения",
    (table) => {
      expect(pathsForWebhook(upd(table, { slug: "x" }))).toEqual([]);
    },
  );
});

describe("ревалидация после правок мимо админки: подвал и /brands", () => {
  it("предмет: /brands (мастера с предметами идут первыми, у пустых — «Сейчас нет в наличии»)", () => {
    expect(pathsForWebhook(upd("items", { slug: "vaza" }))).toContain("/brands");
  });

  it("раздел: layout целиком — колонка «Разделы» в подвале есть на каждой ISR-странице", () => {
    expect(layoutsForWebhook(upd("categories", { slug: "farfor" }))).toEqual(["/"]);
    const del = webhookSchema.parse({ type: "DELETE", table: "categories", record: null, old_record: { slug: "x" } });
    expect(layoutsForWebhook(del)).toEqual(["/"]);
  });

  it.each(["items", "eras", "makers", "journal_posts", "inquiries", "constructor"])(
    "%s: подвал не меняется — layout не сбрасываем",
    (table) => {
      expect(layoutsForWebhook(upd(table, { slug: "x" }))).toEqual([]);
    },
  );
});

describe("secretsEqual", () => {
  beforeEach(() => {
    compared.length = 0;
  });

  it("сравнивает строки", () => {
    expect(secretsEqual("abc", "abc")).toBe(true);
    expect(secretsEqual("abc", "abd")).toBe(false);
    expect(secretsEqual("abc", "abcd")).toBe(false);
    expect(secretsEqual("", "")).toBe(false);
    expect(secretsEqual("abc", "")).toBe(false);
  });

  it("длина секрета не влияет на сравнение: всегда два SHA-256 по 32 байта", () => {
    expect(secretsEqual("short", "a-much-longer-secret-value")).toBe(false);
    expect(compared).toHaveLength(1);
    expect(compared[0].map((b) => b.length)).toEqual([32, 32]);
  });
});
