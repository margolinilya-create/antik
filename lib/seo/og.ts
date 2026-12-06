import type { ItemStatus } from "@/types/database";

/**
 * Строка статуса на OG-картинке предмета. Цены нет никогда: все цены «по запросу»
 * (CLAUDE.md §5, миграция 0020), картинка не должна стать каналом утечки.
 */
export function ogStatusLine(status: ItemStatus | null | undefined): string | null {
  switch (status) {
    case "in_stock":
      return "В наличии";
    case "reserved":
      return "В резерве";
    case "sold":
      return "Продано";
    default:
      return null;
  }
}
