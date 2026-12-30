import { countryByCode } from "./countries";

export type FacetCounts = Record<"country" | "motif" | "type" | "color", Map<string, number>>;
export interface FacetRow {
  colors: string[] | null;
  motifs: string[] | null;
  mark_type: string | null;
  maker: { country_code: string | null };
}

/** Считаем клейма, а не число вхождений признака в массив. */
export function countMarkFacets(rows: FacetRow[]): FacetCounts {
  const counts: FacetCounts = { country: new Map(), motif: new Map(), color: new Map(), type: new Map() };
  function add(field: keyof FacetCounts, value?: string | null) {
    if (value) counts[field].set(value, (counts[field].get(value) ?? 0) + 1);
  }
  for (const row of rows) {
    add("country", countryByCode(row.maker.country_code)?.slug);
    add("type", row.mark_type);
    for (const color of new Set(row.colors)) add("color", color);
    for (const motif of new Set(row.motifs)) add("motif", motif);
  }
  return counts;
}
