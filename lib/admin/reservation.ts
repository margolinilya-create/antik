import type { LinkedItem } from "@/lib/queries/admin";

/**
 * Какие кнопки резерва показать у заявки. Резерв — всё или ничего, как в RPC
 * reserve_from_inquiry: если хоть один предмет не «в наличии», кнопки нет, а занятые
 * предметы перечислены.
 */
export function reservationActions(items: LinkedItem[]): {
  canReserve: boolean;
  canSettle: boolean;
  blocked: LinkedItem[];
} {
  const canSettle = items.some((i) => i.reserved_here);
  const blocked = canSettle ? [] : items.filter((i) => i.status !== "in_stock");
  return { canReserve: items.length > 0 && !canSettle && blocked.length === 0, canSettle, blocked };
}
