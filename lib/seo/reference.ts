import { truncateMeta } from "@/lib/seo/item-meta";
import { stripBrand } from "@/lib/seo/title";
import { formatYears } from "@/lib/reference/years";
import { COLORS, MARK_TYPES } from "@/lib/reference/vocab";
import type { CountryInfo } from "@/lib/reference/countries";
import type { ClueDetail, FactoryReference, MarkDetail } from "@/lib/reference/types";

// Заголовки и правила индексации справочника марок. Бренд в title не пишем: его
// добавляет шаблон корневого layout (`%s — RELIQUA`).

/** Марка без собственного текста хотя бы такой длины — тонкая страница, noindex. */
export const MIN_DESCRIPTION_CHARS = 300;

export function isMarkIndexable(
  m: Pick<MarkDetail, "status" | "description_ru" | "sources">,
): boolean {
  return (
    m.status === "published" &&
    (m.description_ru?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS &&
    m.sources.length > 0
  );
}

/** Датирующая надпись индексируется по тому же порогу, что и марка: свой текст и источник. */
export function isClueIndexable(c: Pick<ClueDetail, "explanation_ru" | "sources">): boolean {
  return (c.explanation_ru?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS && c.sources.length > 0;
}

const years = (m: Pick<MarkDetail, "year_from" | "year_to" | "is_approximate">) =>
  formatYears(m.year_from, m.year_to, { approximate: m.is_approximate });

export function markTitle(
  m: Pick<MarkDetail, "seo_title" | "maker_name_ru" | "name_ru" | "year_from" | "year_to" | "is_approximate">,
): string {
  const own = m.seo_title?.trim();
  if (own) return stripBrand(own);
  return `Марка ${m.maker_name_ru} ${years(m)}: ${m.name_ru}`;
}

export function markDescription(m: MarkDetail): string {
  const own = m.seo_description?.trim();
  if (own) return truncateMeta(own);
  const parts = [`${m.name_ru} — марка ${m.maker_name_ru}, ${years(m)}.`];
  if (m.inscription_text) parts.push(`Надпись «${m.inscription_text}».`);
  const look = [
    m.mark_type ? MARK_TYPES[m.mark_type] : null,
    ...m.colors.filter((c) => Object.hasOwn(COLORS, c)).map((c) => COLORS[c].ru),
  ].filter(Boolean);
  if (look.length) parts.push(`${look.join(", ")}.`);
  parts.push("Как датировать, с чем путают, источники.");
  return truncateMeta(parts.join(" "));
}

export function factoryTitle(f: Pick<FactoryReference, "name_ru" | "name_original">): string {
  return `Клейма и марки ${f.name_ru}${f.name_original ? ` (${f.name_original})` : ""}`;
}

export function countryTitle(c: CountryInfo): string {
  return `Клейма ${c.adjective_gen} фарфора: фабрики и марки`;
}

export function clueTitle(c: { phrase: string }): string {
  return `«${c.phrase}» на фарфоре: как датировать`;
}
