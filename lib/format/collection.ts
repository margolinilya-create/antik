import type { ItemDetail } from "@/types/database";

export const FEATURED_SLUG = "marguerites-lalique";

// When the maker has its own line, suppress only an exact trailing attribution.
export function collectionTitle(title: string, maker?: string | null) {
  const suffix = maker && ` ${maker}`;
  return suffix && title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

export function displayTitle(item: ItemDetail) {
  const title = collectionTitle(item.title_ru, item.maker?.name_ru);
  return item.slug === FEATURED_SLUG && title.startsWith("«") ? `Чаша ${title}` : title;
}

// У «Marguerites» вид сверху — второй ракурс. Обложку каталога и порядок в БД сохраняем.
export function displayImages({ slug, images }: Pick<ItemDetail, "slug" | "images">) {
  if (slug !== FEATURED_SLUG || images.length < 2) return images;
  const [cover, overhead, ...rest] = images;
  return [overhead, cover, ...rest];
}

export function sectionCount(n: number, locative = false) {
  const form = new Intl.PluralRules("ru").select(n);
  if (locative) return `в ${n} ${form === "one" ? "разделе" : "разделах"}`;
  return `${n} ${form === "one" ? "раздел" : form === "few" ? "раздела" : "разделов"}`;
}
