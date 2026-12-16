"use client";

import { ArrowRight } from "lucide-react";
import type { CartItem } from "@/lib/cart/store";
import { useBuyNow } from "@/lib/hooks/useBuyNow";
import { WaitlistForm } from "./WaitlistForm";
import type { ItemStatus } from "@/types/database";

/**
 * The single primary CTA on an item page. Puts the item in the cart and goes
 * straight to оформление — one click from «хочу» to the form, while still
 * allowing several предмета in one заявка. Quantity is always 1: каждый
 * предмет уникален, поэтому повторный клик не дублирует позицию.
 */
export function BuyButton({
  item,
  status,
}: {
  item: CartItem;
  status: ItemStatus;
}) {
  const buyNow = useBuyNow(item);

  if (status === "sold") {
    return (
      <button
        disabled
        className="w-full cursor-not-allowed border border-line px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-faint"
      >
        Продано
      </button>
    );
  }

  if (status === "reserved") {
    return (
      <div className="space-y-3">
        <button
          disabled
          className="w-full cursor-not-allowed border border-line px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-faint"
        >
          В резерве
        </button>
        <WaitlistForm itemSlug={item.slug} />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={buyNow}
      className="gallery-primary w-full justify-between px-4 py-3.5 text-base sm:px-6 sm:py-4"
    >
      {item.price_on_request || item.price == null ? "Запросить стоимость" : "Приобрести"}
      <ArrowRight size={22} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
