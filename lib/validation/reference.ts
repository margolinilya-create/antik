import { z } from "zod";
import { isUuid } from "@/lib/admin/ids";
import { COUNTRIES } from "@/lib/reference/countries";
import {
  COLORS,
  COMMONS_LICENSES,
  CONFIDENCE,
  MAKER_KINDS,
  MAKER_RELATIONS,
  MARK_TYPES,
  MOTIFS,
  REFERENCE_STATUSES,
  SOURCE_KINDS,
  SOURCE_RELIABILITY,
  SUPPORTS,
} from "@/lib/reference/vocab";
import { fieldsValid, optionalYear } from "@/lib/validation/item";
import { slugField } from "@/lib/validation/slug";
import { optionalText as text } from "@/lib/validation/text";

// Формы админки справочника марок (план 2). Ошибки — по-русски и у своего поля; проверки по
// нескольким полям идут вместе с ошибками других полей (`when`), как в форме предмета.

const keys = (o: Record<string, unknown>) => Object.keys(o) as [string, ...string[]];
const oneOf = (o: Record<string, unknown>, label: string) =>
  z.enum(keys(o), { error: `${label}: выберите из списка` });
const listOf = (o: Record<string, unknown>, label: string) =>
  z
    .array(z.string())
    .default([])
    .refine((a) => a.every((v) => Object.hasOwn(o, v)), { message: `${label}: выберите из списка` })
    .transform((a) => [...new Set(a)]);
const uuid = (message: string) => z.string().refine(isUuid, { message });
const blankToNull = (v: unknown) => (v == null || (typeof v === "string" && v.trim() === "") ? null : v);
const sortOrder = z.coerce
  .number({ error: "Порядок: целое число" })
  .int("Порядок: целое число")
  .min(0, "Порядок: от 0")
  .max(100_000, "Порядок: до 100 000")
  .default(0);

const YEARS_ORDER = "«Год до» не может быть раньше «Год от»";
const yearsInOrder = <T extends Record<string, unknown>>(from: keyof T & string, to: keyof T & string) => ({
  check: (d: T) => d[from] == null || d[to] == null || (d[from] as number) <= (d[to] as number),
  opts: {
    path: [to],
    message: YEARS_ORDER,
    when: ({ issues }: { issues: readonly { path?: readonly PropertyKey[] }[] }) => fieldsValid(issues, [from, to]),
  },
});

const markYears = yearsInOrder<{ year_from: number | null; year_to: number | null }>("year_from", "year_to");

export const markSchema = z
  .object({
    maker_id: uuid("Выберите фабрику"),
    name_ru: z.string().trim().min(1, "Укажите название").max(200, "Название: не длиннее 200 символов"),
    slug: slugField,
    inscription_text: text(500, "Надпись"),
    inscription_translation_ru: text(500, "Перевод"),
    inscription_translit: text(500, "Транслитерация"),
    mark_type: z.preprocess(blankToNull, oneOf(MARK_TYPES, "Тип марки").nullable()),
    colors: listOf(COLORS, "Цвет"),
    motifs: listOf(MOTIFS, "Мотив"),
    year_from: optionalYear("Год от"),
    year_to: optionalYear("Год до"),
    period_text: text(200, "Период словами"),
    is_approximate: z.boolean().default(false),
    confidence: oneOf(CONFIDENCE, "Достоверность").default("low"),
    placement_ru: text(1000, "Где ставилась"),
    description_ru: text(20000, "Описание"),
    dating_ru: text(20000, "Как датировать"),
    confusions_ru: text(20000, "С чем путают"),
    fakes_ru: text(20000, "Подделки"),
    notes_ru: text(20000, "Примечания"),
    seo_title: text(120, "SEO title"),
    seo_description: text(300, "SEO description"),
    sort_order: sortOrder,
  })
  .refine(markYears.check, markYears.opts);

export type MarkInput = z.infer<typeof markSchema>;

export const clueSchema = z
  .object({
    phrase: z.string().trim().min(1, "Укажите надпись").max(200, "Надпись: не длиннее 200 символов"),
    slug: slugField,
    year_from: optionalYear("Год от"),
    year_to: optionalYear("Год до"),
    explanation_ru: text(20000, "Объяснение"),
    confidence: oneOf(CONFIDENCE, "Достоверность").default("low"),
    seo_title: text(120, "SEO title"),
    seo_description: text(300, "SEO description"),
    sort_order: sortOrder,
  })
  .refine(markYears.check, markYears.opts);

export type ClueInput = z.infer<typeof clueSchema>;

const HTTP_URL = /^https?:\/\/[^\s/]+\.[^\s]+$/i;
const httpUrl = (label: string) =>
  z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .max(2000, `${label}: не длиннее 2000 символов`)
      .regex(HTTP_URL, `${label}: адрес http(s)://…`)
      .nullable(),
  );

export const sourceSchema = z.object({
  title: z.string().trim().min(1, "Укажите название источника").max(300, "Название: не длиннее 300 символов"),
  author: text(300, "Автор"),
  year: optionalYear("Год"),
  publisher: text(300, "Издатель"),
  url: httpUrl("Ссылка"),
  kind: oneOf(SOURCE_KINDS, "Вид").default("web"),
  reliability: oneOf(SOURCE_RELIABILITY, "Надёжность").default("secondary"),
});

export type SourceInput = z.infer<typeof sourceSchema>;

export const sourceLinkSchema = z.object({
  source_id: uuid("Выберите источник"),
  locator: text(300, "Место в источнике"),
  supports: listOf(SUPPORTS, "Подтверждает"),
});

export type SourceLinkInput = z.infer<typeof sourceLinkSchema>;

const LICENSES: readonly string[] = COMMONS_LICENSES;
const COMMONS_PAGE = /^https:\/\/commons\.wikimedia\.org\/\S+$/;

/**
 * Атрибуция фото марки. Commons (спека): только PD / CC0 / CC BY / CC BY-SA, с автором и
 * страницей файла на Commons. Рисунок из книги в общественном достоянии — автор с названием,
 * годом и страницей, лицензия и ссылка на скан (Internet Archive, библиотека). Все проверки — в одном superRefine, чтобы владелец увидел их сразу.
 */
export const markImageMetaSchema = z
  .object({
    source: z.enum(["commons", "book", "museum", "own_upload"], { error: "Источник фото: выберите из списка" }),
    alt_ru: text(300, "Описание фото"),
    author: text(300, "Автор"),
    license: text(100, "Лицензия"),
    license_url: text(2000, "Ссылка на лицензию"),
    source_page_url: text(2000, "Страница файла"),
  })
  .superRefine((d, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (d.license != null && !LICENSES.includes(d.license)) issue("license", "Лицензия: только PD, CC0, CC BY или CC BY-SA");
    if (d.license_url != null && !HTTP_URL.test(d.license_url)) issue("license_url", "Ссылка на лицензию: адрес http(s)://…");
    if (d.source === "commons") {
      if (d.author == null) issue("author", "Commons: укажите автора");
      if (d.license == null) issue("license", "Commons: укажите лицензию");
      if (d.source_page_url == null || !COMMONS_PAGE.test(d.source_page_url))
        issue("source_page_url", "Страница файла: адрес https://commons.wikimedia.org/…");
    } else if (d.source === "museum") {
      if (d.author == null) issue("author", "Укажите музей и авторство снимка");
      if (d.license == null) issue("license", "Укажите лицензию музея");
      if (d.source_page_url == null || !HTTP_URL.test(d.source_page_url))
        issue("source_page_url", "Добавьте ссылку на страницу экспоната в музее");
    } else if (d.source === "book") {
      if (d.author == null) issue("author", "Книга: укажите автора, название, год и страницу");
      if (d.license == null) issue("license", "Книга: укажите лицензию (для старых изданий — Public domain)");
      if (d.source_page_url == null || !HTTP_URL.test(d.source_page_url)) issue("source_page_url", "Скан книги: адрес http(s)://…");
    } else if (d.source_page_url != null && !HTTP_URL.test(d.source_page_url)) {
      issue("source_page_url", "Страница файла: адрес http(s)://…");
    }
  });

export type MarkImageMeta = z.infer<typeof markImageMetaSchema>;

const COUNTRY_CODES = new Set(COUNTRIES.map((c) => c.code));
const factoryYears = yearsInOrder<{ active_from: number | null; active_to: number | null }>("active_from", "active_to");

export const makerReferenceSchema = z
  .object({
    kind: oneOf(MAKER_KINDS, "Вид").default("factory"),
    name_original: text(200, "Название в оригинале"),
    country_code: z.preprocess(
      blankToNull,
      z
        .string()
        .refine((c) => COUNTRY_CODES.has(c), { message: "Страна: выберите из списка" })
        .nullable(),
    ),
    city: text(120, "Город"),
    active_from: optionalYear("Год от"),
    active_to: optionalYear("Год до"),
    show_in_store: z.boolean().default(true),
    reference_status: oneOf(REFERENCE_STATUSES, "Статус справочника").default("draft"),
  })
  .refine(factoryYears.check, factoryYears.opts);

export type MakerReferenceInput = z.infer<typeof makerReferenceSchema>;

export const makerRelationSchema = z.object({
  to_maker_id: uuid("Выберите фабрику"),
  relation: oneOf(MAKER_RELATIONS, "Связь"),
  year: optionalYear("Год"),
  note_ru: text(500, "Примечание"),
});

export type MakerRelationInput = z.infer<typeof makerRelationSchema>;

const optionalUuid = (message: string) => z.preprocess(blankToNull, uuid(message).nullable());

/** Термин словаря (/slovar, 0032). Статус меняет отдельное действие. */
export const glossaryTermSchema = z.object({
  term_ru: z.string().trim().min(1, "Укажите термин").max(200, "Термин: не длиннее 200 символов"),
  slug: slugField,
  term_original: text(200, "Оригинальное название"),
  short_def_ru: text(300, "Краткое определение"),
  body_ru: text(20000, "Текст"),
  material_id: optionalUuid("Материал: выберите из списка"),
  technique_id: optionalUuid("Техника: выберите из списка"),
  seo_title: text(120, "SEO title"),
  seo_description: text(300, "SEO description"),
  sort_order: sortOrder,
});

export type GlossaryTermInput = z.infer<typeof glossaryTermSchema>;
