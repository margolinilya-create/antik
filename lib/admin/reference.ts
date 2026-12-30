// Пути витрины, которые сбрасывает правка справочника марок в админке, и адреса для IndexNow.
// Шаблоны — с route group (CLAUDE.md §8): без неё revalidatePath ничего не сбрасывает.

export const FACTORY_TEMPLATE = "/(storefront)/marki/[maker]";
export const MARK_TEMPLATE = "/(storefront)/marki/[maker]/[mark]";
export const COUNTRY_TEMPLATE = "/(storefront)/marki/strana/[country]";
export const CLUE_TEMPLATE = "/(storefront)/marki/priznaki/[slug]";
// Название марки видно и на витрине галереи: «Клеймо» в карточке предмета, «Марки и клейма» у бренда.
export const ITEM_TEMPLATE = "/(storefront)/item/[slug]";
const CATEGORY_TEMPLATE = "/(storefront)/category/[slug]";
export const MAKER_TEMPLATE = "/(storefront)/maker/[slug]";
// Словарь (/slovar): источники у него общие со справочником марок.
export const GLOSSARY_TEMPLATE = "/(storefront)/slovar/[term]";

export interface ReferencePaths {
  /** Для revalidatePath: адреса и шаблоны страниц. */
  revalidate: string[];
  /** Для IndexNow: только адреса опубликованного (пусто у черновика). */
  ping: string[];
}

const uniq = (xs: (string | null | undefined | false)[]): string[] => [
  ...new Set(xs.filter((x): x is string => typeof x === "string" && x.length > 0)),
];

const countries = (slugs: readonly string[]) => slugs.map((s) => `/marki/strana/${s}`);

export function markPaths(p: {
  makerSlug: string;
  slug: string;
  oldMakerSlug?: string | null;
  oldSlug?: string | null;
  countrySlugs: readonly string[];
  published: boolean;
}): ReferencePaths {
  const current = `/marki/${p.makerSlug}/${p.slug}`;
  const oldMaker = p.oldMakerSlug ?? p.makerSlug;
  const old = `/marki/${oldMaker}/${p.oldSlug ?? p.slug}`;
  const moved = old !== current;
  return {
    revalidate: uniq([
      "/marki",
      "/collectors",
      "/brands",
      "/sitemap.xml",
      `/marki/${p.makerSlug}`,
      current,
      moved && `/marki/${oldMaker}`,
      moved && old,
      ...countries(p.countrySlugs),
      CLUE_TEMPLATE,
      "/(storefront)/journal/[slug]",
      GLOSSARY_TEMPLATE,
      ITEM_TEMPLATE,
      MAKER_TEMPLATE,
      "/admin/marks",
    ]),
    ping: p.published ? uniq([current, `/marki/${p.makerSlug}`, moved && old]) : [],
  };
}

export function cluePaths(p: { slug: string; oldSlug?: string | null; published: boolean }): ReferencePaths {
  const current = `/marki/priznaki/${p.slug}`;
  const old = p.oldSlug && p.oldSlug !== p.slug ? `/marki/priznaki/${p.oldSlug}` : null;
  return {
    revalidate: uniq(["/marki/priznaki", current, old, "/sitemap.xml", MARK_TEMPLATE, "/admin/clues"]),
    ping: p.published ? uniq([current, "/marki/priznaki", old]) : [],
  };
}

export function glossaryPaths(p: { slug: string; oldSlug?: string | null; published: boolean }): ReferencePaths {
  const current = `/slovar/${p.slug}`;
  const old = p.oldSlug && p.oldSlug !== p.slug ? `/slovar/${p.oldSlug}` : null;
  return {
    revalidate: uniq(["/slovar", current, old, "/sitemap.xml", "/collectors", MAKER_TEMPLATE, FACTORY_TEMPLATE, GLOSSARY_TEMPLATE, "/(storefront)/journal/[slug]", "/admin/glossary"]),
    ping: p.published ? uniq([current, "/slovar", old]) : [],
  };
}

export function factoryPaths(p: { slug: string; countrySlugs: readonly string[]; published: boolean }): ReferencePaths {
  return {
    revalidate: uniq([
      "/marki",
      "/sitemap.xml",
      `/marki/${p.slug}`,
      `/maker/${p.slug}`,
      CATEGORY_TEMPLATE,
      ITEM_TEMPLATE,
      "/brands",
      "/collectors",
      "/(storefront)/journal/[slug]",
      ...countries(p.countrySlugs),
      MARK_TEMPLATE,
      CLUE_TEMPLATE,
      "/admin/factories",
    ]),
    ping: p.published ? uniq([`/marki/${p.slug}`]) : [],
  };
}

/**
 * Правка мастера в общих справочниках (/admin/taxonomy): имя и slug фабрики видны и в справочнике марок.
 * Страну правка не меняет, но строка мастера её не несёт — сбрасываем шаблон страниц стран.
 */
export function makerTermPaths(slugs: readonly (string | null | undefined)[]): ReferencePaths {
  return {
    revalidate: uniq([
      "/marki", "/collectors", "/brands", "/(storefront)/journal/[slug]",
      ...slugs.map((s) => s && `/marki/${s}`), MARK_TEMPLATE, CLUE_TEMPLATE, COUNTRY_TEMPLATE, CATEGORY_TEMPLATE, ITEM_TEMPLATE,
    ]),
    ping: [],
  };
}

/** Почему марка или надпись закрыта от поисковиков (порог — isMarkIndexable / isClueIndexable). */
export function indexReasons(p: { textLength: number; sourceCount: number }): string[] {
  const out: string[] = [];
  if (p.textLength < 300) out.push(`описание короче 300 символов (сейчас ${p.textLength})`);
  if (p.sourceCount === 0) out.push("нет ни одного источника");
  return out;
}
