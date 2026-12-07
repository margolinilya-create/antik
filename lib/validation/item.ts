import { z } from "zod";
import { slugField } from "@/lib/validation/slug";

/** Пределы чисел предмета (C-03): размеры до 100 м, вес до 10 т, цена — в пределах numeric(12,2). */
export const DIM_MAX_MM = 100_000;
export const WEIGHT_MAX_G = 10_000_000;
export const PRICE_MAX = 9_999_999_999;
export const YEAR_MIN = 1;

/** 100000 → «100 000» (обычный пробел: текст ошибки сравнивают тесты). */
const groups = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const blank = (v: unknown) => v == null || (typeof v === "string" && v.trim() === "");
const numberIn = z.union([z.string(), z.number(), z.null()]).optional();

/** Необязательное целое от 1 до max (max — функция: текущий год считается при проверке). */
export const optPositiveInt = (max: number | (() => number), message: (max: number) => string) =>
  numberIn.transform((v, ctx) => {
    if (blank(v)) return null;
    const n = Number(typeof v === "string" ? v.trim() : v);
    const limit = typeof max === "function" ? max() : max;
    if (!Number.isInteger(n) || n < 1 || n > limit) {
      ctx.addIssue({ code: "custom", message: message(limit) });
      return z.NEVER;
    }
    return n;
  });

const dimension = (label: string) =>
  optPositiveInt(DIM_MAX_MM, (max) => `${label}: целое число от 1 до ${groups(max)} мм`);
export const optionalYear = (label: string) =>
  optPositiveInt(
    () => new Date().getFullYear(),
    (max) => `${label}: целое число от ${YEAR_MIN} до ${max}`,
  );

const optPrice = numberIn.transform((v, ctx) => {
  if (blank(v)) return null;
  const n = Number(typeof v === "string" ? v.trim() : v);
  if (!Number.isFinite(n) || n < 0.01 || n > PRICE_MAX) {
    ctx.addIssue({ code: "custom", message: `Цена: число от 0,01 до ${groups(PRICE_MAX)}` });
    return z.NEVER;
  }
  return n;
});

const optStr = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => {
    const s = (v ?? "").toString().trim();
    return s === "" ? null : s;
  });

/** Нет ошибок у этих полей — значит, их значения уже разобраны и межполевую проверку можно делать. */
export const fieldsValid = (issues: readonly { path?: readonly PropertyKey[] }[], keys: readonly string[]) =>
  !issues.some((i) => keys.includes(String(i.path?.[0])));

export const itemSchema = z.object({
  title_ru: z.string().trim().min(2, "Укажите название"),
  slug: slugField,
  subtitle_ru: optStr,
  description_ru: optStr,
  category_id: optStr,
  era_id: optStr,
  maker_id: optStr,
  condition: z
    .enum(["mint", "excellent", "good", "fair", "restored", "as_is"])
    .nullish()
    .or(z.literal("").transform(() => null)),
  condition_note_ru: optStr,
  provenance_ru: optStr,
  year_made_text: optStr,
  year_made_from: optionalYear("Год от"),
  year_made_to: optionalYear("Год до"),
  length_mm: dimension("Длина"),
  height_mm: dimension("Высота"),
  width_mm: dimension("Ширина"),
  depth_mm: dimension("Глубина"),
  diameter_mm: dimension("Диаметр"),
  weight_g: optPositiveInt(WEIGHT_MAX_G, (max) => `Вес: целое число от 1 до ${groups(max)} г`),
  price: optPrice,
  currency: z.enum(["RUB", "USD", "EUR"]).default("RUB"),
  price_on_request: z.coerce.boolean().default(false),
  status: z
    .enum(["draft", "in_stock", "reserved", "sold", "archived"])
    .default("draft"),
  is_featured: z.coerce.boolean().default(false),
  seo_title: optStr,
  seo_description: optStr,
  material_ids: z.array(z.string()).default([]),
  technique_ids: z.array(z.string()).default([]),
})
  // Проверки по нескольким полям идут и при ошибках в других полях (по умолчанию Zod их пропускает,
  // и владелец увидел бы их только со второй попытки) — но не при ошибке в своих полях.
  .refine((d) => !(d.price_on_request && d.price != null), {
    path: ["price"],
    message: "Цена «по запросу»: оставьте поле «Цена» пустым.",
    when: ({ issues }) => fieldsValid(issues, ["price", "price_on_request"]),
  })
  .refine((d) => d.year_made_from == null || d.year_made_to == null || d.year_made_from <= d.year_made_to, {
    path: ["year_made_to"],
    message: "«Год до» не может быть раньше «Год от»",
    when: ({ issues }) => fieldsValid(issues, ["year_made_from", "year_made_to"]),
  });

export type ItemInput = z.infer<typeof itemSchema>;
