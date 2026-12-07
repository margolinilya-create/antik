/**
 * Бренд в конце `seo_title`, написанного владельцем: «… | RELIQUA», «… — RELIQUA», «… - RELIQUA».
 * Шаблон корневого layout (`%s — RELIQUA`) добавляет бренд сам, поэтому без этой правки он
 * выходил дважды («Как ухаживать… | RELIQUA — RELIQUA»). Бренд в середине строки не трогаем.
 */
const TRAILING_BRAND = /\s*[|—–-]\s*RELIQUA\s*$/i;

export function stripBrand(title: string): string {
  return title.replace(TRAILING_BRAND, "").trim();
}
