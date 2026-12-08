/**
 * Ключ перемонтирования формы админки — из её собственных полей.
 *
 * Форма после успешного сохранения монтируется заново и показывает ровно сохранённое (CLAUDE.md §10).
 * Ключ по `updated_at` перемонтировал бы её и после соседних действий, которые меняют строку, но не поля
 * формы (кнопки публикации, история фабрики), и стирал бы несохранённый ввод. Поэтому ключ — только поля
 * самой формы.
 */
export const MARK_FORM_FIELDS = [
  "maker_id",
  "name_ru",
  "slug",
  "mark_type",
  "inscription_text",
  "inscription_translation_ru",
  "inscription_translit",
  "colors",
  "motifs",
  "year_from",
  "year_to",
  "period_text",
  "is_approximate",
  "confidence",
  "placement_ru",
  "description_ru",
  "dating_ru",
  "confusions_ru",
  "fakes_ru",
  "notes_ru",
  "seo_title",
  "seo_description",
  "sort_order",
] as const;

export const CLUE_FORM_FIELDS = [
  "phrase",
  "slug",
  "year_from",
  "year_to",
  "confidence",
  "sort_order",
  "explanation_ru",
  "seo_title",
  "seo_description",
] as const;

export const GLOSSARY_FORM_FIELDS = [
  "term_ru",
  "slug",
  "term_original",
  "short_def_ru",
  "body_ru",
  "material_id",
  "technique_id",
  "sort_order",
  "seo_title",
  "seo_description",
] as const;

export const FACTORY_FORM_FIELDS = [
  "kind",
  "name_original",
  "reference_status",
  "country_code",
  "city",
  "active_from",
  "active_to",
  "show_in_store",
] as const;

export function formKey<T extends object>(row: T, fields: readonly string[]): string {
  const record = row as Record<string, unknown>;
  return JSON.stringify(fields.map((field) => record[field] ?? null));
}
