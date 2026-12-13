// Словарь терминов фарфора (/slovar, миграция 0032): типы и чистые правила страниц.
// Строки приходят из lib/queries/glossary.ts. Термин индексируется по тому же порогу, что марка
// и датирующая надпись (§8): свой текст не короче MIN_DESCRIPTION_CHARS и хотя бы один источник.

import { MIN_DESCRIPTION_CHARS } from "@/lib/seo/reference";
import { stripBrand } from "@/lib/seo/title";
import { truncateMeta } from "@/lib/seo/item-meta";
import type { Source } from "@/lib/reference/types";

export const GLOSSARY_PATH = "/slovar";

export interface GlossaryTermSummary {
  slug: string;
  term_ru: string;
  term_original: string | null;
  short_def_ru: string | null;
}

export interface GlossaryTermDetail extends GlossaryTermSummary {
  body_ru: string | null;
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
  sources: Source[];
  /** Материал и техника каталога, о которых термин: ссылка на каталог с этим фильтром. */
  material: { slug: string; name_ru: string } | null;
  technique: { slug: string; name_ru: string } | null;
}

export function isTermIndexable(t: Pick<GlossaryTermDetail, "body_ru" | "sources">): boolean {
  return (t.body_ru?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS && t.sources.length > 0;
}

export function termTitle(
  t: Pick<GlossaryTermDetail, "seo_title" | "term_ru" | "term_original">,
): string {
  const own = t.seo_title?.trim();
  if (own) return stripBrand(own);
  return `${t.term_ru}${t.term_original ? ` (${t.term_original})` : ""} в фарфоре: что это`;
}

export function termDescription(
  t: Pick<GlossaryTermDetail, "seo_description" | "short_def_ru" | "term_ru">,
): string {
  const own = t.seo_description?.trim();
  if (own) return truncateMeta(own);
  const def = t.short_def_ru?.trim();
  if (def) return truncateMeta(`${t.term_ru}: ${def} Подробное объяснение и источники — в словаре фарфора.`);
  return truncateMeta(`${t.term_ru} — термин из словаря фарфора: что он означает и где встречается.`);
}

const CYRILLIC = /^[А-Я]$/;
const LATIN = /^[A-Z]$/;
const rank = (letter: string) => (CYRILLIC.test(letter) ? 0 : LATIN.test(letter) ? 1 : 2);

/** Термины по первой букве: кириллица по алфавиту (Ё — вместе с Е), затем латиница, затем прочее. */
export function groupByLetter<T extends Pick<GlossaryTermSummary, "term_ru">>(
  terms: T[],
): { letter: string; terms: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const t of terms) {
    // Opening quotes and punctuation do not form separate alphabet groups.
    const first = (t.term_ru.trim().match(/[\p{L}\p{N}]/u)?.[0] ?? "#").toLocaleUpperCase("ru");
    const letter = first === "Ё" ? "Е" : first || "#";
    groups.set(letter, [...(groups.get(letter) ?? []), t]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, "ru"))
    .map(([letter, list]) => ({
      letter,
      terms: list.sort((a, b) => a.term_ru.localeCompare(b.term_ru, "ru")),
    }));
}
