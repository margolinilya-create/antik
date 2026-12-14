import type { Metadata } from "next";
import { stripBrand } from "@/lib/seo/title";
import { pageMeta } from "@/lib/seo/meta";

/**
 * Порог индексации лендинга раздела, эпохи или мастера: столько опубликованных предметов
 * (`in_stock`, `reserved`, `sold` — проданные остаются на витрине). Ниже порога лендинг отвечает
 * 200 (текст и ссылки нужны для навигации), но с `noindex, follow` и не попадает в sitemap;
 * адрес вернётся в индекс сам, когда у него появится предмет.
 */
export const MIN_LANDING_ITEMS = 1;

export type LandingKind = "category" | "era" | "maker";

export function landingRobots(total: number): Metadata["robots"] | undefined {
  return total >= MIN_LANDING_ITEMS ? undefined : { index: false, follow: true };
}

export interface LandingTerm {
  name_ru: string;
  seo_title: string | null;
  seo_description: string | null;
  /** Девиз мастера — запасное описание его страницы. */
  tagline_ru?: string | null;
}

function fallbackTitle(kind: LandingKind, name: string): string {
  switch (kind) {
    case "category":
      return `${name} — купить антиквариат`;
    case "era":
      return `Антиквариат эпохи «${name}»`;
    case "maker":
      return `${name} — антиквариат`;
  }
}

/** Без «в наличии»: на лендинге и проданные предметы (§2.2), а новых утверждений о галерее нет (§2.4). */
function fallbackDescription(kind: LandingKind, name: string): string {
  switch (kind) {
    case "category":
      return `Раздел «${name}» в галерее RELIQUA. Рассмотрите фотографии, уточните состояние и запросите стоимость предмета.`;
    case "era":
      return `Антикварные предметы эпохи «${name}» в галерее RELIQUA. Фотографии, описания и подбор для коллекции.`;
    case "maker":
      return `Антиквариат бренда «${name}»: история, клейма, предметы галереи RELIQUA.`;
  }
}

/**
 * Метаданные лендинга. Заголовок — строка: бренд добавляет шаблон корневого layout
 * (`%s — RELIQUA`), а бренд в конце `seo_title` владельца снимает `stripBrand`.
 * `total` — число опубликованных предметов лендинга (тот же запрос, что у страницы).
 */
export function landingMetadata(
  kind: LandingKind,
  slug: string,
  term: LandingTerm,
  total: number,
): Metadata {
  const ownTitle = term.seo_title ? stripBrand(term.seo_title) : "";
  const robots = landingRobots(total);
  return pageMeta({
    path: `/${kind}/${slug}`,
    title: ownTitle || fallbackTitle(kind, term.name_ru),
    description:
      term.seo_description || term.tagline_ru || fallbackDescription(kind, term.name_ru),
    robots,
  });
}
