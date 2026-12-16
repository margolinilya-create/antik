import type { ItemDetail } from "@/types/database";

export const BOWL_SLUG = "marguerites-lalique";

// When the maker has its own line, suppress only an exact trailing attribution.
export function collectionTitle(title: string, maker?: string | null) {
  const suffix = maker && ` ${maker}`;
  return suffix && title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

export function displayTitle(item: ItemDetail) {
  const title = collectionTitle(item.title_ru, item.maker?.name_ru);
  return item.slug === BOWL_SLUG && title.startsWith("«") ? `Чаша ${title}` : title;
}

// Меняем только первый ракурс галереи. Фотографии каталога, корзины и OG остаются на месте.
export function displayImages({ images }: Pick<ItemDetail, "images">, imageId?: string | null) {
  const index = imageId ? images.findIndex((image) => image.id === imageId) : -1;
  if (index <= 0) return images;
  return [images[index], ...images.slice(0, index), ...images.slice(index + 1)];
}

export function sectionCount(n: number, locative = false) {
  const form = new Intl.PluralRules("ru").select(n);
  if (locative) return `в ${n} ${form === "one" ? "разделе" : "разделах"}`;
  return `${n} ${form === "one" ? "раздел" : form === "few" ? "раздела" : "разделов"}`;
}
