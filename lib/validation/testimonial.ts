import { z } from "zod";

const optText = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v)).nullable().optional();

export const testimonialSchema = z
  .object({
    author_name: z.string().trim().min(2, "Имя — от 2 символов").max(120),
    author_role: optText(120),
    text_ru: z.string().trim().min(10, "Текст — от 10 символов").max(2000),
    rating: z.coerce.number().int().min(1, "Оценка 1–5").max(5, "Оценка 1–5"),
    source: optText(80),
    source_url: z
      .string()
      .trim()
      .refine((v) => v === "" || /^https:\/\//.test(v), "Ссылка должна начинаться с https://")
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    is_verified: z.boolean(),
    is_published: z.boolean(),
    sort_order: z.coerce.number().int().default(0),
  })
  // §2.7: на витрине и в рейтинге — только отзывы с источником (то же — CHECK в БД, 0021).
  .refine((t) => !t.is_published || !!t.source, {
    path: ["source"],
    message: "У опубликованного отзыва укажите источник",
  })
  .refine((t) => !t.is_verified || !!t.source, {
    path: ["source"],
    message: "У проверенного отзыва укажите источник",
  });

export type TestimonialInput = z.infer<typeof testimonialSchema>;
