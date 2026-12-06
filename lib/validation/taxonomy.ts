import { z } from "zod";
import { optionalText } from "@/lib/validation/text";

/** Поля бренда у мастера. Тексты пишет владелец (CLAUDE.md §2.4) — здесь только длины. */
export const makerFieldsSchema = z.object({
  name_en: optionalText(120, "Имя латиницей"),
  country: optionalText(80, "Страна"),
  founded: optionalText(40, "Основан"),
  tagline_ru: optionalText(200, "Девиз"),
  bio_ru: optionalText(8000, "Биография"),
  is_featured: z.boolean().default(false),
});

export type MakerFieldsInput = z.input<typeof makerFieldsSchema>;
