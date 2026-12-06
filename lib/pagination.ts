/** Страница списка: строки и общее число (count: "exact"). */
export interface PageResult<T> {
  rows: T[];
  total: number;
}

/** Потолок номера страницы: защищает .range() от смещений в миллиарды. */
const MAX_PAGE = 10000;

/** ?page=… → целое ≥ 1; мусор и дроби → 1. */
export function parsePage(raw: string | string[] | undefined | null): number {
  const v = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, MAX_PAGE) : 1;
}

/** Границы для Supabase .range(from, to) — обе включительно. */
export function pageRange(page: number, size: number): { from: number; to: number } {
  const from = (page - 1) * size;
  return { from, to: from + size - 1 };
}

export function countPages(total: number, size: number): number {
  return Math.max(1, Math.ceil(Math.max(0, total) / size));
}

/** Ссылка на страницу с теми же фильтрами; пустые значения и старый page выкидываются. */
export function pageHref(
  basePath: string,
  params: Record<string, string | undefined>,
  page: number,
): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && k !== "page") next.set(k, v);
  if (page > 1) next.set("page", String(page));
  const qs = next.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
