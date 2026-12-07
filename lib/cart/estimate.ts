import type { CartItem } from "@/lib/cart/store";
import type { Currency } from "@/types/database";

export interface CartEstimate {
  total: number;
  currency: Currency;
  /** В корзине есть и предметы «по запросу» — сумма только по предметам с ценой. */
  partial: boolean;
}

/**
 * Ориентировочная сумма корзины (B-03, A-02). Все цены «по запросу» — суммы нет вовсе (`null`):
 * ни «0 ₽», ни «Ориентировочно». Если цена у предмета всё же появится — сумма только по таким
 * предметам (валюта первого из них).
 */
export function cartEstimate(items: readonly CartItem[]): CartEstimate | null {
  const priced = items.filter((i) => !i.price_on_request && typeof i.price === "number" && i.price > 0);
  if (priced.length === 0) return null;
  return {
    total: priced.reduce((sum, i) => sum + (i.price as number), 0),
    currency: priced[0].currency,
    partial: priced.length < items.length,
  };
}
