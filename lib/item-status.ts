import type { ItemStatus } from "@/types/database";

/**
 * Статусы опубликованного предмета (CLAUDE.md §2.2): у него есть страница на витрине, он считается
 * на лендингах и в sitemap. Черновик — 404, архив — 308 в раздел. Один список на весь код.
 */
export const LIVE_STATUSES: readonly ItemStatus[] = ["in_stock", "reserved", "sold"];

export function isLiveStatus(status: unknown): status is ItemStatus {
  return (LIVE_STATUSES as readonly unknown[]).includes(status);
}
