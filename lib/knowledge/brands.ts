import { factoryName, normalizeKnowledgeText, withoutMarkWord } from "./search";
import type { BrandListItem } from "@/lib/queries/makers";
import type { FactorySummary } from "@/lib/reference/types";
import { countryByCode } from "@/lib/reference/countries";
import { formatYears } from "@/lib/reference/years";
import { getBrandIdentity, type BrandIdentity } from "./identity";
import { brandContentKey } from "./keys";

export { normalizeKnowledgeText };

export interface KnowledgeBrand {
  slug: string;
  editorial_key: string;
  name_ru: string;
  name_original: string | null;
  country: string | null;
  city: string | null;
  founded: string | null;
  tagline_ru: string | null;
  href: string;
  has_reference: boolean;
  mark_count: number;
  item_count: number;
  identity: BrandIdentity | null;
}

/** Both existing public routes remain canonical. Overlapping records appear once. */
export function mergeKnowledgeBrands(brands: BrandListItem[], factories: FactorySummary[]): KnowledgeBrand[] {
  const refs = new Map(factories.map((f) => [f.slug, f]));
  const merged = new Map<string, KnowledgeBrand>();
  for (const b of brands) {
    const f = refs.get(b.slug);
    merged.set(b.slug, {
      slug: b.slug, name_ru: b.name_ru,
      editorial_key: brandContentKey(b),
      name_original: b.name_en ?? f?.name_original ?? null,
      country: b.country ?? countryByCode(f?.country_code)?.name_ru ?? null,
      city: f?.city ?? null, founded: b.founded,
      tagline_ru: b.tagline_ru, href: `/maker/${b.slug}`,
      has_reference: Boolean(f), mark_count: f?.mark_count ?? 0, item_count: b.item_count,
      identity: getBrandIdentity(b.slug, f?.identity_mark ? [f.identity_mark] : [], b.id),
    });
  }
  for (const f of factories) {
    if (merged.has(f.slug)) continue;
    merged.set(f.slug, {
      slug: f.slug, name_ru: f.name_ru, name_original: f.name_original,
      editorial_key: brandContentKey(f),
      country: countryByCode(f.country_code)?.name_ru ?? null,
      city: f.city,
      founded: f.active_from != null ? formatYears(f.active_from, f.active_to) : null,
      tagline_ru: null, href: `/marki/${f.slug}`, has_reference: true,
      mark_count: f.mark_count, item_count: 0,
      identity: getBrandIdentity(f.slug, f.identity_mark ? [f.identity_mark] : [], f.id),
    });
  }
  return [...merged.values()].sort((a, b) => a.name_ru.localeCompare(b.name_ru, "ru"));
}

/** Query tokens must all match; original names and slugs support Latin searches. */
export function findKnowledgeBrands(brands: KnowledgeBrand[], q: string): KnowledgeBrand[] {
  const known = factoryName(q);
  const tokens = normalizeKnowledgeText(withoutMarkWord(q)).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return brands.filter((b) => {
    if (known?.key === b.editorial_key) return true;
    const text = normalizeKnowledgeText([b.name_ru, b.name_original, b.slug, b.country, b.city, b.tagline_ru].filter(Boolean).join(" "));
    return tokens.every((token) => text.includes(token));
  });
}
