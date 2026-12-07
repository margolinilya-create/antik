import { describe, expect, it } from "vitest";
import { MIN_LANDING_ITEMS, landingMetadata, landingRobots } from "@/lib/seo/landing";

describe("landingRobots — лендинг индексируется только с опубликованными предметами", () => {
  it("0 предметов — noindex, follow (страница отвечает 200, ссылки остаются)", () => {
    expect(landingRobots(0)).toEqual({ index: false, follow: true });
  });

  it("порог — один предмет: дальше robots не нужен", () => {
    expect(MIN_LANDING_ITEMS).toBe(1);
    expect(landingRobots(1)).toBeUndefined();
    expect(landingRobots(29)).toBeUndefined();
  });
});

const term = { name_ru: "Фарфор", seo_title: null, seo_description: null };

describe("landingMetadata — заголовок через шаблон «%s — RELIQUA», без absolute", () => {
  it("раздел: seo_title без бренда в конце, строка (шаблон layout добавит бренд один раз)", () => {
    const meta = landingMetadata("category", "farfor", { ...term, seo_title: "Антикварный фарфор — ИФЗ | RELIQUA" }, 3);
    expect(meta.title).toBe("Антикварный фарфор — ИФЗ");
    expect(meta.alternates).toEqual({ canonical: "/category/farfor" });
    expect(meta.robots).toBeUndefined();
  });

  it("эпоха: seo_title без бренда; без seo_title — запасной заголовок", () => {
    expect(landingMetadata("era", "modern", { ...term, name_ru: "Модерн", seo_title: "Модерн | RELIQUA" }, 1).title).toBe("Модерн");
    const meta = landingMetadata("era", "modern", { ...term, name_ru: "Модерн" }, 1);
    expect(meta.title).toBe("Антиквариат эпохи «Модерн»");
    expect(meta.alternates).toEqual({ canonical: "/era/modern" });
  });

  it("мастер: seo_title без бренда; описание — seo_description, затем девиз, затем шаблон", () => {
    const maker = { ...term, name_ru: "Кузнецовъ", seo_title: "Кузнецовъ — фарфор — RELIQUA" };
    expect(landingMetadata("maker", "kuznetsov", maker, 2).title).toBe("Кузнецовъ — фарфор");
    expect(landingMetadata("maker", "kuznetsov", { ...maker, tagline_ru: "Девиз" }, 2).description).toBe("Девиз");
    expect(
      landingMetadata("maker", "kuznetsov", { ...maker, seo_description: "Описание", tagline_ru: "Девиз" }, 2).description,
    ).toBe("Описание");
    const fallback = landingMetadata("maker", "kuznetsov", { ...term, name_ru: "Кузнецовъ" }, 2);
    expect(fallback.title).toBe("Кузнецовъ — антиквариат");
    expect(fallback.alternates).toEqual({ canonical: "/maker/kuznetsov" });
  });

  it("ни у одного вида нет absolute-заголовка и бренда внутри title", () => {
    for (const kind of ["category", "era", "maker"] as const) {
      const meta = landingMetadata(kind, "x", { ...term, seo_title: "Заголовок | RELIQUA" }, 1);
      expect(typeof meta.title).toBe("string");
      expect(String(meta.title)).not.toMatch(/RELIQUA/);
    }
  });

  it("пустой лендинг — noindex, follow; canonical остаётся своим адресом", () => {
    const meta = landingMetadata("category", "samovary", term, 0);
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates).toEqual({ canonical: "/category/samovary" });
  });
});

describe("запасное описание лендинга без «в наличии» (W2-P: на лендинге и проданные предметы)", () => {
  it.each(["category", "era", "maker"] as const)("%s", (kind) => {
    const d = String(landingMetadata(kind, "x", { name_ru: "Фарфор", seo_title: null, seo_description: null }, 3).description);
    expect(d).toContain("Фарфор");
    expect(d).not.toMatch(/в наличии/i);
  });
});
