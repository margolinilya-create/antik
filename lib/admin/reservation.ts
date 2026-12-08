import type { LinkedItem } from "@/lib/queries/admin";

/**
 * Какие кнопки резерва показать у заявки. Резерв — всё или ничего, как в RPC
 * reserve_from_inquiry: если хоть один предмет не «в наличии», кнопки нет, а занятые
 * предметы перечислены. Проданные по этой же заявке — не «занятые»: `soldHere` (C-17).
 */
export function reservationActions(items: LinkedItem[]): {
  canReserve: boolean;
  canSettle: boolean;
  blocked: LinkedItem[];
  soldHere: boolean;
} {
  const canSettle = items.some((i) => i.reserved_here);
  const soldHere = items.some((i) => i.sold_here);
  const blocked = canSettle ? [] : items.filter((i) => i.status !== "in_stock" && !i.sold_here);
  return {
    canReserve: items.length > 0 && !canSettle && !soldHere && blocked.length === 0,
    canSettle,
    blocked,
    soldHere,
  };
}
