import { z } from "zod";
import CyrillicToTranslitImport from "cyrillic-to-translit-js";

/**
 * Адрес страницы (slug) — одно правило для предметов, справочников и статей журнала.
 * Латиница в нижнем регистре, цифры, одиночные дефисы между ними. Тот же шаблон и лимит — CHECK
 * <таблица>_slug_check в БД (миграция 0029) и белый список редиректов (lib/redirects.ts): совпадение
 * держит tests/unit/db-rules-sync.test.ts.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX = 100;

export const SLUG_ERROR = "Адрес (slug): только латинские буквы, цифры и дефисы";
export const SLUG_TOO_LONG = `Адрес (slug): не длиннее ${SLUG_MAX} символов`;

// Пакет — CommonJS-конструктор с вольными типами: фиксируем форму.
const CyrillicToTranslit = CyrillicToTranslitImport as unknown as new () => {
  transform: (input: string, separator?: string) => string;
};
const translit = new CyrillicToTranslit();

/**
 * Любой текст → кандидат в адрес: кириллица транслитом, латиница без диакритики, нижний регистр,
 * всё прочее (пробелы, «/», «..», знаки) — дефис; повторы и края схлопываются. Может вернуть "".
 * Диакритику снимаем после транслита: NFKD разобрал бы «й» и «ё» до транслитерации.
 */
export function normalizeSlug(input: string): string {
  return translit
    .transform(input, "-")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export const isSlug = (s: string): boolean => s.length <= SLUG_MAX && SLUG_PATTERN.test(s);

/**
 * Адрес, введённый владельцем. Пусто → `{ slug: null }` (адрес возьмут из названия или оставят
 * прежний). Иначе — нормализованный адрес или русский текст ошибки для поля.
 */
export function parseSlugInput(input: unknown): { slug: string | null; error?: never } | { error: string } {
  const raw = typeof input === "string" ? input.trim() : "";
  if (raw === "") return { slug: null };
  const slug = normalizeSlug(raw);
  if (slug.length > SLUG_MAX) return { error: SLUG_TOO_LONG };
  if (!SLUG_PATTERN.test(slug)) return { error: SLUG_ERROR };
  return { slug };
}

/** Адрес из названия: длинное название режется до SLUG_MAX по границе слова. "" — в названии нет ни буквы, ни цифры. */
export function slugFromTitle(title: string): string {
  const slug = normalizeSlug(title);
  if (slug.length <= SLUG_MAX) return slug;
  const cut = slug.slice(0, SLUG_MAX + 1);
  const atWord = cut.lastIndexOf("-");
  return (atWord > 0 ? cut.slice(0, atWord) : slug.slice(0, SLUG_MAX)).replace(/-$/, "");
}

/** Поле формы «Адрес (slug)»: пусто → null, иначе нормализованный адрес; ошибка — у поля. */
export const slugField = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v, ctx) => {
    const r = parseSlugInput(v);
    if (r.error !== undefined) {
      ctx.addIssue({ code: "custom", message: r.error });
      return z.NEVER;
    }
    return r.slug;
  });
