import { isLiveStatus } from "@/lib/item-status";
import type { ItemStatus } from "@/types/database";

/** Есть ли у предмета публичная страница — показывать ли «Открыть на сайте» (черновик — 404, архив — 308). */
export function itemHasPublicPage(status: ItemStatus): boolean {
  return isLiveStatus(status);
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
