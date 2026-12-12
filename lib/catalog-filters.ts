type Params = Record<string, string | undefined>;
export const CATALOG_FILTER_KEYS = ["category", "era", "maker", "material", "condition", "q", "price_min", "price_max"] as const;
export type CatalogFilterKey = (typeof CATALOG_FILTER_KEYS)[number];

export function activeCatalogKeys(params: Params): CatalogFilterKey[] {
  return CATALOG_FILTER_KEYS.filter((key) => Boolean(params[key]?.trim()));
}

/** Смена фильтра всегда начинает выдачу с первой страницы. */
export function toggleCatalogFilter(params: Params, key: string, value: string): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && k !== "page" && k !== "offset") next.set(k, v);
  }
  if (next.get(key) === value) next.delete(key);
  else next.set(key, value);
  const qs = next.toString();
  return qs ? `/catalog?${qs}` : "/catalog";
}
