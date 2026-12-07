import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { SLUG_MAX, SLUG_PATTERN } from "@/lib/validation/slug";
import { REDIRECT_TARGET, isSafeRedirectTarget } from "@/lib/redirects";

/**
 * Правила адресов живут в двух местах: в коде (lib/validation/slug.ts, lib/redirects.ts) и в CHECK
 * миграции 0029. Тест читает текст миграции и не даёт им разойтись: правило slug — то же самое
 * (Postgres-регэксп без незахватывающей группы), лимит длины тот же, белый список целей редиректа
 * ведёт себя одинаково на наборе адресов.
 */
const dir = path.join(process.cwd(), "supabase/migrations");
const file = readdirSync(dir).find((f) => f.startsWith("0029_"));
const sql = file ? readFileSync(path.join(dir, file), "utf8") : "";

const SLUG_TABLES = ["items", "categories", "eras", "makers", "materials", "techniques", "journal_posts"];

describe("миграция 0029 и код: одно правило slug", () => {
  it("миграция 0029 есть", () => {
    expect(file).toBeDefined();
  });

  it.each(SLUG_TABLES)("%s: CHECK slug = SLUG_PATTERN и SLUG_MAX", (table) => {
    const m = sql.match(
      new RegExp(
        `alter table ${table}\\s+add constraint ${table}_slug_check\\s+check \\(slug ~ '([^']+)' and char_length\\(slug\\) <= (\\d+)\\)`,
      ),
    );
    expect(m, table).not.toBeNull();
    expect(m![1]).toBe(SLUG_PATTERN.source.replaceAll("(?:", "("));
    expect(Number(m![2])).toBe(SLUG_MAX);
  });
});

describe("миграция 0029 и код: белый список адресов редиректа", () => {
  const pattern = (name: string): RegExp => {
    const m = sql.match(new RegExp(`add constraint ${name}\\s+check \\(\\s*${name.includes("old") ? "old" : "new"}_path ~ '([^']+)'`));
    expect(m, name).not.toBeNull();
    return new RegExp(m![1]);
  };

  const SAMPLES = [
    "/item/vaza",
    "/item/vaza-meissen-1890",
    "/category/farfor",
    "/era/xix-vek",
    "/maker/meissen",
    "/journal/kak-otlichit",
    "/catalog",
    "/journal",
    "/catalog/",
    "/journal/",
    "/admin",
    "/item/",
    "/item/Vaza",
    "/item/a_b",
    "/item/a--b",
    "/item/-a",
    "/item/a/b",
    "/item/a/../../admin",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\\/evil.example",
    "//evil.example",
    "https://evil.example",
    "/%5Cevil.example",
  ];

  it("цель (new_path): БД и REDIRECT_TARGET отвечают одинаково", () => {
    const db = pattern("slug_redirects_new_path_check");
    for (const s of SAMPLES) expect(db.test(s), JSON.stringify(s)).toBe(REDIRECT_TARGET.test(s));
  });

  it("старый адрес (old_path): страница со slug, без /catalog и /journal", () => {
    const db = pattern("slug_redirects_old_path_check");
    for (const s of SAMPLES) {
      const expected = REDIRECT_TARGET.test(s) && s !== "/catalog" && s !== "/journal";
      expect(db.test(s), JSON.stringify(s)).toBe(expected);
    }
  });

  it("лимит slug в адресе редиректа — SLUG_MAX", () => {
    expect(sql).toMatch(new RegExp(`char_length\\(substring\\(new_path from '\\[\\^/\\]\\+\\$'\\)\\) <= ${SLUG_MAX}`));
    expect(sql).toMatch(new RegExp(`char_length\\(substring\\(old_path from '\\[\\^/\\]\\+\\$'\\)\\) <= ${SLUG_MAX}`));
    expect(isSafeRedirectTarget("/item/" + "a".repeat(SLUG_MAX))).toBe(true);
    expect(isSafeRedirectTarget("/item/" + "a".repeat(SLUG_MAX + 1))).toBe(false);
  });
});
