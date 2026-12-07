import { describe, expect, it } from "vitest";
import { testimonialSchema } from "@/lib/validation/testimonial";

const ok = {
  author_name: "Анна К.",
  author_role: "",
  text_ru: "Купили кресло, всё как на фото.",
  rating: 5,
  source: "Яндекс Карты",
  source_url: "https://yandex.ru/maps/org/123",
  is_verified: true,
  is_published: true,
  sort_order: 0,
};

describe("testimonialSchema", () => {
  it("принимает корректный отзыв, пустые строки → null", () => {
    const r = testimonialSchema.parse(ok);
    expect(r.author_role).toBeNull();
    expect(r.rating).toBe(5);
  });
  it.each([
    [{ rating: 0 }, "rating"],
    [{ rating: 6 }, "rating"],
    [{ author_name: "А" }, "author_name"],
    [{ text_ru: "коротко" }, "text_ru"],
    [{ source_url: "http://x.ru" }, "source_url"],
  ])("отклоняет %j", (patch, field) => {
    const r = testimonialSchema.safeParse({ ...ok, ...patch });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path[0]).toBe(field);
  });
  it("проверенный отзыв требует источник", () => {
    const r = testimonialSchema.safeParse({ ...ok, source: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path[0]).toBe("source");
  });
  it("опубликованный отзыв требует источник (§2.7)", () => {
    const r = testimonialSchema.safeParse({ ...ok, is_verified: false, source: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]).toMatchObject({
      path: ["source"],
      message: "У опубликованного отзыва укажите источник",
    });
  });
  it("пробельная строка — не источник", () => {
    const r = testimonialSchema.safeParse({ ...ok, is_verified: false, source: "   " });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path[0]).toBe("source");
  });
  it("проверенный, но снятый с публикации — тоже только с источником", () => {
    const r = testimonialSchema.safeParse({ ...ok, is_published: false, source: "" });
    expect(r.error?.issues[0]).toMatchObject({
      path: ["source"],
      message: "У проверенного отзыва укажите источник",
    });
  });
  it("черновик без источника сохраняется", () => {
    const r = testimonialSchema.safeParse({
      ...ok,
      is_published: false,
      is_verified: false,
      source: "",
      source_url: "",
    });
    expect(r.success).toBe(true);
  });
});
