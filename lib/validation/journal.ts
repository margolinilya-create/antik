import { z } from "zod";
import { JOURNAL_SLUG } from "@/lib/admin/journal";
import { optionalText as text } from "@/lib/validation/text";

export const journalSchema = z.object({
  title_ru: z.string().trim().min(2, "Укажите заголовок").max(200, "Заголовок: не длиннее 200 символов"),
  slug: z
    .string()
    .trim()
    .max(120, "Адрес: не длиннее 120 символов")
    .refine((v) => v === "" || JOURNAL_SLUG.test(v), "Адрес — латиница, цифры и дефисы, например kleima-na-serebre")
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  excerpt_ru: text(400, "Анонс"),
  body_ru: text(60000, "Текст"),
  seo_title: text(120, "SEO title"),
  seo_description: text(300, "SEO description"),
  is_featured: z.boolean(),
  publish: z.boolean(),
});

export type JournalInput = z.infer<typeof journalSchema>;
