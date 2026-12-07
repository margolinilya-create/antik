// Страны справочника: ISO-код в БД (makers.country_code) ↔ адрес /marki/strana/<slug>.
// adjective_gen — для заголовков «Клейма немецкого фарфора».

export interface CountryInfo {
  code: string;
  slug: string;
  name_ru: string;
  adjective_gen: string;
}

export const COUNTRIES: readonly CountryInfo[] = [
  { code: "RU", slug: "rossiya", name_ru: "Россия", adjective_gen: "русского" },
  { code: "SU", slug: "sssr", name_ru: "СССР", adjective_gen: "советского" },
  { code: "DE", slug: "germaniya", name_ru: "Германия", adjective_gen: "немецкого" },
  { code: "AT", slug: "avstriya", name_ru: "Австрия", adjective_gen: "австрийского" },
  { code: "CZ", slug: "chekhiya", name_ru: "Чехия", adjective_gen: "чешского" },
  { code: "FR", slug: "frantsiya", name_ru: "Франция", adjective_gen: "французского" },
  { code: "GB", slug: "velikobritaniya", name_ru: "Великобритания", adjective_gen: "английского" },
  { code: "DK", slug: "daniya", name_ru: "Дания", adjective_gen: "датского" },
  { code: "HU", slug: "vengriya", name_ru: "Венгрия", adjective_gen: "венгерского" },
  { code: "IT", slug: "italiya", name_ru: "Италия", adjective_gen: "итальянского" },
  { code: "PL", slug: "polsha", name_ru: "Польша", adjective_gen: "польского" },
  { code: "ES", slug: "ispaniya", name_ru: "Испания", adjective_gen: "испанского" },
  { code: "NL", slug: "niderlandy", name_ru: "Нидерланды", adjective_gen: "голландского" },
  { code: "SE", slug: "shvetsiya", name_ru: "Швеция", adjective_gen: "шведского" },
  { code: "JP", slug: "yaponiya", name_ru: "Япония", adjective_gen: "японского" },
  { code: "CN", slug: "kitay", name_ru: "Китай", adjective_gen: "китайского" },
  { code: "LV", slug: "latviya", name_ru: "Латвия", adjective_gen: "латвийского" },
  { code: "UA", slug: "ukraina", name_ru: "Украина", adjective_gen: "украинского" },
  { code: "BY", slug: "belarus", name_ru: "Беларусь", adjective_gen: "белорусского" },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
const BY_SLUG = new Map(COUNTRIES.map((c) => [c.slug, c]));

export const countryByCode = (code: string | null | undefined): CountryInfo | null =>
  (code && BY_CODE.get(code)) || null;
export const countryBySlug = (slug: string | null | undefined): CountryInfo | null =>
  (slug && BY_SLUG.get(slug)) || null;
