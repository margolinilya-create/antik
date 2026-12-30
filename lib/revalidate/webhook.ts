import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const row = z.record(z.string(), z.unknown()).nullable();

export const webhookSchema = z.object({
  type: z.enum(["INSERT", "UPDATE", "DELETE"]),
  table: z.string(),
  schema: z.string().optional(),
  record: row,
  old_record: row,
});
export type DbWebhook = z.infer<typeof webhookSchema>;

/** Витрина: главная, каталог и sitemap устаревают при любой правке её таблиц. */
const STOREFRONT = ["/", "/catalog", "/sections", "/sitemap.xml"];
/** Справочник марок (/marki) живёт отдельно от каталога: свой хаб, свои шаблоны. */
const REFERENCE = ["/marki", "/sitemap.xml"];
const FACTORY = "/(storefront)/marki/[maker]";
const MARK = "/(storefront)/marki/[maker]/[mark]";
const COUNTRY = "/(storefront)/marki/strana/[country]";
const CLUE = "/(storefront)/marki/priznaki/[slug]";
/** Словарь (/slovar): свой список и страница термина. */
const GLOSSARY = ["/slovar", "/sitemap.xml"];
const TERM = "/(storefront)/slovar/[term]";

interface TableRule {
  /** Адрес страницы строки: prefix + slug; null — у строки нет своего адреса из одного slug. */
  prefix: string | null;
  /** Шаблоны — путь к файлу страницы, с route group: без неё revalidatePath(p, "page") сбрасывает
   *  тег, которого у страниц нет. */
  paths: string[];
}

const RULES: Record<string, TableRule> = {
  // Лендинги показывают предметы. /brands: мастера с предметами идут первыми, у пустых — «Сейчас нет в наличии».
  items: {
    prefix: "/item/",
    paths: [
      ...STOREFRONT,
      "/(storefront)/category/[slug]",
      "/(storefront)/era/[slug]",
      "/(storefront)/maker/[slug]",
      "/brands",
    ],
  },
  storefront_slots: { prefix: null, paths: ["/", "/sections", "/(storefront)/item/[slug]"] },
  categories: { prefix: "/category/", paths: STOREFRONT },
  eras: { prefix: "/era/", paths: STOREFRONT },
  // Мастер — и коммерческая страница /maker, и фабрика в справочнике /marki.
  makers: {
    prefix: "/maker/",
    paths: [...STOREFRONT, "/brands", "/marki", FACTORY, COUNTRY, "/(storefront)/category/[slug]", "/(storefront)/item/[slug]"],
  },
  journal_posts: { prefix: "/journal/", paths: [...STOREFRONT, "/journal"] },
  // Адрес марки — /marki/<фабрика>/<марка>, а в строке только maker_id: сбрасываем шаблоны.
  // Название марки — ещё и в «Клейме» карточки предмета и в «Марках и клеймах» у бренда.
  marks: { prefix: null, paths: [...REFERENCE, FACTORY, MARK, COUNTRY, "/(storefront)/item/[slug]", "/(storefront)/maker/[slug]"] },
  // Надпись показана на страницах марок, которые её несут.
  dating_clues: { prefix: "/marki/priznaki/", paths: [...REFERENCE, "/marki/priznaki", MARK] },
  // Связи справочника (план 2): своего slug у строк нет — сбрасываются шаблоны тех страниц,
  // что их показывают. Sitemap — в REFERENCE: источники решают, индексируется ли запись.
  mark_images: { prefix: null, paths: [...REFERENCE, MARK, FACTORY] },
  mark_sources: { prefix: null, paths: [...REFERENCE, MARK] },
  mark_dating_clues: { prefix: null, paths: [...REFERENCE, MARK, CLUE, "/marki/priznaki"] },
  // Марка предмета: «Клеймо» в карточке предмета, предметы на марке, «Марки и клейма» у бренда.
  item_marks: { prefix: null, paths: [...REFERENCE, MARK, FACTORY, "/(storefront)/item/[slug]", "/(storefront)/maker/[slug]"] },
  maker_relations: { prefix: null, paths: [...REFERENCE, FACTORY] },
  maker_reference_texts: { prefix: null, paths: [...REFERENCE, FACTORY] },
  maker_sources: { prefix: null, paths: [...REFERENCE, FACTORY] },
  clue_sources: { prefix: null, paths: [...REFERENCE, CLUE] },
  // Источник общий для справочника марок и словаря.
  reference_sources: { prefix: null, paths: [...REFERENCE, MARK, FACTORY, CLUE, TERM] },
  glossary_terms: { prefix: "/slovar/", paths: [...GLOSSARY, TERM] },
  glossary_sources: { prefix: null, paths: [...GLOSSARY, TERM] },
};

// Published records also appear in the shared knowledge hub and related-reading blocks.
const KNOWLEDGE_DEPENDENCIES: Record<string, string[]> = {
  items: ["/collectors", TERM],
  makers: ["/collectors", MARK, CLUE, "/(storefront)/maker/[slug]", "/(storefront)/journal/[slug]"],
  marks: ["/collectors", "/brands", TERM, CLUE, "/(storefront)/journal/[slug]"],
  mark_images: ["/collectors", "/brands", TERM, CLUE, "/(storefront)/journal/[slug]", "/(storefront)/maker/[slug]"],
  maker_reference_texts: ["/collectors", "/(storefront)/maker/[slug]"],
  maker_sources: ["/collectors", "/(storefront)/maker/[slug]"],
  maker_relations: ["/collectors", "/(storefront)/maker/[slug]"],
  reference_sources: ["/(storefront)/maker/[slug]"],
  glossary_terms: ["/collectors", "/(storefront)/journal/[slug]", "/(storefront)/maker/[slug]", FACTORY],
  journal_posts: ["/collectors", "/(storefront)/maker/[slug]", FACTORY, MARK, TERM, "/(storefront)/journal/[slug]"],
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Какие страницы устарели после изменения строки. Шаблоны с [..] — для revalidatePath(p, "page"). */
export function pathsForWebhook(p: DbWebhook): string[] {
  // Имя таблицы приходит снаружи: Object.hasOwn, иначе "constructor" и "__proto__" — из прототипа.
  if (!Object.hasOwn(RULES, p.table)) return [];
  const { prefix, paths } = RULES[p.table];
  const slugs = new Set<string>();
  if (prefix) {
    for (const r of [p.record, p.old_record]) {
      const s = r?.slug;
      if (typeof s === "string" && SLUG.test(s)) slugs.add(prefix + s);
    }
  }
  const knowledge = Object.hasOwn(KNOWLEDGE_DEPENDENCIES, p.table) ? KNOWLEDGE_DEPENDENCIES[p.table] : [];
  return [...new Set([...paths, ...knowledge, ...slugs])];
}

/**
 * Layout, которые надо сбросить целиком (`revalidatePath(p, "layout")`): колонка «Разделы» в
 * подвале витрины есть на каждой ISR-странице, поэтому правка раздела сбрасывает layout «/».
 */
export function layoutsForWebhook(p: DbWebhook): string[] {
  return p.table === "categories" ? ["/"] : [];
}

const sha256 = (v: string) => createHash("sha256").update(v).digest();

/**
 * Сравнение секрета за постоянное время: сравниваются SHA-256 обоих значений,
 * так что и длина секрета не утекает. Пустой секрет никогда не совпадает.
 */
export function secretsEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  return timingSafeEqual(sha256(a), sha256(b));
}
