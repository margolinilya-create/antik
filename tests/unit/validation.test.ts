import { describe, it, expect } from "vitest";
import { itemSchema } from "@/lib/validation/item";
import { inquirySchema } from "@/lib/validation/inquiry";
import { fieldErrorsOf } from "@/lib/validation/text";

describe("itemSchema", () => {
  it("requires a title of at least 2 chars", () => {
    expect(itemSchema.safeParse({ title_ru: "" }).success).toBe(false);
    expect(itemSchema.safeParse({ title_ru: "Самовар" }).success).toBe(true);
  });

  it("coerces empty numeric strings to null", () => {
    const r = itemSchema.parse({ title_ru: "Самовар", height_mm: "", price: "" });
    expect(r.height_mm).toBeNull();
    expect(r.price).toBeNull();
  });

  it("parses numeric strings", () => {
    const r = itemSchema.parse({ title_ru: "Самовар", height_mm: "450", price: "85000.50" });
    expect(r.height_mm).toBe(450);
    expect(r.price).toBe(85000.5);
  });

  it("defaults status to draft and currency to RUB", () => {
    const r = itemSchema.parse({ title_ru: "Самовар" });
    expect(r.status).toBe("draft");
    expect(r.currency).toBe("RUB");
    expect(r.material_ids).toEqual([]);
  });

  it("rejects a price on a «по запросу» item", () => {
    const r = itemSchema.safeParse({ title_ru: "Самовар", price: "1000", price_on_request: true });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["price"]);
  });

  it("accepts «по запросу» without a price", () => {
    expect(
      itemSchema.safeParse({ title_ru: "Самовар", price: "", price_on_request: true }).success,
    ).toBe(true);
  });
});

describe("itemSchema: числа (C-03)", () => {
  const issue = (input: Record<string, unknown>) => {
    const r = itemSchema.safeParse({ title_ru: "Самовар", ...input });
    expect(r.success, JSON.stringify(input)).toBe(false);
    return r.error!.issues[0];
  };
  const YEAR = new Date().getFullYear();

  it.each([
    ["height_mm", "Высота"],
    ["width_mm", "Ширина"],
    ["depth_mm", "Глубина"],
    ["length_mm", "Длина"],
    ["diameter_mm", "Диаметр"],
  ])("%s: ноль, минус, дробь и больше 100 000 мм — ошибка у поля", (key, label) => {
    for (const v of ["0", "-12", "12.5", "100001", "abc"]) {
      expect(issue({ [key]: v })).toMatchObject({
        path: [key],
        message: `${label}: целое число от 1 до 100 000 мм`,
      });
    }
    expect(itemSchema.parse({ title_ru: "Самовар", [key]: "100000" })[key as "height_mm"]).toBe(100000);
    expect(itemSchema.parse({ title_ru: "Самовар", [key]: "1" })[key as "height_mm"]).toBe(1);
  });

  it("вес: от 1 до 10 000 000 г", () => {
    expect(issue({ weight_g: "-3" })).toMatchObject({ path: ["weight_g"], message: "Вес: целое число от 1 до 10 000 000 г" });
    expect(issue({ weight_g: "10000001" }).path).toEqual(["weight_g"]);
    expect(itemSchema.parse({ title_ru: "Самовар", weight_g: "10000000" }).weight_g).toBe(10000000);
  });

  it("годы: от 1 до текущего", () => {
    expect(issue({ year_made_from: "0" })).toMatchObject({
      path: ["year_made_from"],
      message: `Год от: целое число от 1 до ${YEAR}`,
    });
    expect(issue({ year_made_to: String(YEAR + 1) })).toMatchObject({
      path: ["year_made_to"],
      message: `Год до: целое число от 1 до ${YEAR}`,
    });
    const r = itemSchema.parse({ title_ru: "Самовар", year_made_from: "1", year_made_to: String(YEAR) });
    expect([r.year_made_from, r.year_made_to]).toEqual([1, YEAR]);
  });

  it("«Год от» позже «Год до» — ошибка у «Год до»", () => {
    expect(issue({ year_made_from: "1950", year_made_to: "1800" })).toMatchObject({
      path: ["year_made_to"],
      message: "«Год до» не может быть раньше «Год от»",
    });
    expect(itemSchema.safeParse({ title_ru: "Самовар", year_made_from: "1850", year_made_to: "1850" }).success).toBe(true);
    // Только одна граница — порядок не проверяется.
    expect(itemSchema.safeParse({ title_ru: "Самовар", year_made_to: "1800" }).success).toBe(true);
  });

  it("порядок лет и «по запросу» с ценой проверяются вместе с ошибками других полей", () => {
    const r = itemSchema.safeParse({
      title_ru: "Самовар",
      height_mm: "-5",
      year_made_from: "1950",
      year_made_to: "1800",
      price: "100",
      price_on_request: true,
    });
    expect(r.success).toBe(false);
    expect(fieldErrorsOf(r.error!.issues)).toEqual({
      height_mm: "Высота: целое число от 1 до 100 000 мм",
      year_made_to: "«Год до» не может быть раньше «Год от»",
      price: "Цена «по запросу»: оставьте поле «Цена» пустым.",
    });
  });

  it("год с ошибкой — порядок лет не проверяется (одна ошибка на поле)", () => {
    const r = itemSchema.safeParse({ title_ru: "Самовар", year_made_from: "abc", year_made_to: "1800" });
    expect(fieldErrorsOf(r.error!.issues)).toEqual({ year_made_from: `Год от: целое число от 1 до ${YEAR}` });
  });

  it("цена: больше нуля и не больше 9 999 999 999 (numeric(12,2))", () => {
    expect(issue({ price: "-1" })).toMatchObject({ path: ["price"], message: "Цена: число от 0,01 до 9 999 999 999" });
    expect(issue({ price: "0" }).path).toEqual(["price"]);
    expect(issue({ price: "99999999999" }).path).toEqual(["price"]);
    expect(itemSchema.parse({ title_ru: "Самовар", price: "9999999999" }).price).toBe(9999999999);
  });

  it("slug нормализуется, мусор — ошибка у поля", () => {
    expect(itemSchema.parse({ title_ru: "Самовар", slug: "Ваза Мейсен" }).slug).toBe("vaza-meisen");
    expect(itemSchema.parse({ title_ru: "Самовар", slug: "" }).slug).toBeNull();
    expect(issue({ slug: "///" })).toMatchObject({ path: ["slug"], message: "Адрес (slug): только латинские буквы, цифры и дефисы" });
  });
});

describe("fieldErrorsOf", () => {
  it("первая ошибка каждого поля, без повторов", () => {
    const r = itemSchema.safeParse({ title_ru: "", height_mm: "-1", width_mm: "0" });
    expect(r.success).toBe(false);
    expect(fieldErrorsOf(r.error!.issues)).toEqual({
      title_ru: "Укажите название",
      height_mm: "Высота: целое число от 1 до 100 000 мм",
      width_mm: "Ширина: целое число от 1 до 100 000 мм",
    });
  });
});

describe("inquirySchema", () => {
  const base = { customer_name: "Иван" };

  it("requires at least one contact channel", () => {
    expect(inquirySchema.safeParse(base).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, phone: "+70000000000" }).success).toBe(true);
    expect(inquirySchema.safeParse({ ...base, telegram: "@ivan" }).success).toBe(true);
  });

  it("requires a name of at least 2 chars", () => {
    expect(inquirySchema.safeParse({ customer_name: "И", phone: "+70000000000" }).success).toBe(false);
  });

  it("имя из одних пробелов — «Укажите имя», а не отказ БД (0029 требует непустое имя)", () => {
    const r = inquirySchema.safeParse({ customer_name: "   ", phone: "+70000000000" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Укажите имя");
    expect(inquirySchema.safeParse({ customer_name: "  Иван ", phone: "+70000000000" }).data?.customer_name).toBe("Иван");
  });

  it("rejects an invalid email", () => {
    expect(
      inquirySchema.safeParse({ ...base, email: "not-an-email" }).success,
    ).toBe(false);
    expect(
      inquirySchema.safeParse({ ...base, email: "ivan@example.com" }).success,
    ).toBe(true);
  });
});
