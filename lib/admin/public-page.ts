import type { ItemStatus } from "@/types/database";

/** Статусы, у которых есть страница предмета на витрине (черновик — 404, архив — 308 в раздел). */
const PUBLIC_ITEM_STATUSES: ReadonlySet<ItemStatus> = new Set(["in_stock", "reserved", "sold"]);

/** Есть ли у предмета публичная страница — показывать ли «Открыть на сайте». */
export function itemHasPublicPage(status: ItemStatus): boolean {
  return PUBLIC_ITEM_STATUSES.has(status);
}

/**
 * Статья опубликована: дата публикации задана и уже наступила. Админка ставит дату «сейчас» при
 * публикации; дата в будущем бывает только после правки мимо админки — ссылку тогда не показываем.
 */
export function journalIsPublished(publishedAt: string | null, now: number = Date.now()): boolean {
  if (!publishedAt) return false;
  const t = Date.parse(publishedAt);
  return Number.isFinite(t) && t <= now;
}
