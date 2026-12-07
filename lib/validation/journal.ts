import { z } from "zod";
import { slugField } from "@/lib/validation/slug";
import { optionalText as text } from "@/lib/validation/text";

export const journalSchema = z.object({
  title_ru: z.string().trim().min(2, "Укажите заголовок").max(200, "Заголовок: не длиннее 200 символов"),
  // Общее правило адреса: кириллица и пробелы становятся латиницей, мусор — ошибка у поля.
  slug: slugField,
  excerpt_ru: text(400, "Анонс"),
  body_ru: text(60000, "Текст"),
  seo_title: text(120, "SEO title"),
  seo_description: text(300, "SEO description"),
  is_featured: z.boolean(),
  publish: z.boolean(),
});

export type JournalInput = z.infer<typeof journalSchema>;
