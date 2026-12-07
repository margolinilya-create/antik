import { describe, it, expect } from "vitest";
import { stripBrand } from "@/lib/seo/title";

describe("stripBrand — бренд в конце seo_title снимается, шаблон добавит его один раз", () => {
  it("«| RELIQUA» и «— RELIQUA» в конце", () => {
    expect(stripBrand("Как ухаживать за антиквариатом | RELIQUA")).toBe("Как ухаживать за антиквариатом");
    expect(stripBrand("Ваза Галле — RELIQUA")).toBe("Ваза Галле");
    expect(stripBrand("Ваза Галле – RELIQUA")).toBe("Ваза Галле");
    expect(stripBrand("Ваза Галле - RELIQUA")).toBe("Ваза Галле");
  });

  it("регистр бренда и пробелы вокруг не важны", () => {
    expect(stripBrand("Ваза Галле | reliqua")).toBe("Ваза Галле");
    expect(stripBrand("Ваза Галле|Reliqua  ")).toBe("Ваза Галле");
  });

  it("без бренда — как есть", () => {
    expect(stripBrand("Ваза Галле")).toBe("Ваза Галле");
  });

  it("бренд в середине не трогается", () => {
    expect(stripBrand("RELIQUA — журнал о фарфоре")).toBe("RELIQUA — журнал о фарфоре");
    expect(stripBrand("Галерея RELIQUA: как выбрать икону")).toBe("Галерея RELIQUA: как выбрать икону");
  });

  it("бренд без разделителя в конце слова не режется", () => {
    expect(stripBrand("Ваза в стиле RELIQUA")).toBe("Ваза в стиле RELIQUA");
  });
});
