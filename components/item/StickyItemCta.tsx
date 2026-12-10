"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/cart/store";
import type { ItemStatus } from "@/types/database";
import { reachGoal } from "@/lib/analytics";
import { useBuyNow } from "@/lib/hooks/useBuyNow";
import { ITEM_CTA_ID } from "./anchors";

/**
 * Липкая панель «Приобрести» на телефоне. Появляется, когда блок кнопок карточки
 * ушёл вверх за экран; на md+ не нужна. Под открытым cookie-баннером скрыта
 * правилом в app/globals.css.
 */
export function StickyItemCta({ item, status }: { item: CartItem; status: ItemStatus }) {
  const [visible, setVisible] = useState(false);
  const buyNow = useBuyNow(item);
  const shown = status === "in_stock" || status === "reserved";

  useEffect(() => {
    if (!shown) return;
    const target = document.getElementById(ITEM_CTA_ID);
    if (!target) return;

    // Блок кнопок ушёл вверх за экран. Только scroll: наблюдатель пересечений молчит
    // при прыжке мимо блока (End, якорь ниже, fling), а scroll ловит и его.
    const isAbove = () => target.getBoundingClientRect().bottom < 0;

    let raf = 0;
    const update = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setVisible(isAbove());
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    // Поворот экрана и смена ширины сдвигают блок без прокрутки.
    window.addEventListener("resize", update);
    update(); // начальное состояние: страница могла открыться уже прокрученной (якорь, восстановление)

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      cancelAnimationFrame(raf);
    };
  }, [shown]);

  if (!shown) return null;

  return (
    <section
      data-sticky-cta
      aria-label="Быстрое действие"
      className={`sticky bottom-0 z-30 -mx-5 border-t border-line bg-bg/95 px-5 pt-3 pb-[calc(0.75rem_+_env(safe-area-inset-bottom))] backdrop-blur transition-[transform,visibility] duration-300 motion-reduce:transition-none md:hidden ${
        visible ? "" : "invisible translate-y-full"
      }`}
    >
      {status === "in_stock" ? (
        <div className="flex items-center gap-4">
          <p className="min-w-0 flex-1 truncate font-display text-base text-ink">{item.title}</p>
          <button
            type="button"
            onClick={() => {
              reachGoal("sticky_cta_click");
              buyNow();
            }}
            className="shrink-0 bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-bg transition-colors hover:bg-ink/85"
          >
            {item.price_on_request || item.price == null ? "Узнать цену" : "Приобрести"}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled
            className="shrink-0 cursor-not-allowed border border-line px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-faint"
          >
            В резерве
          </button>
          <a
            href={`#${ITEM_CTA_ID}`}
            // py-3: поле касания ≈ 40 px, как у кнопки рядом (WCAG 2.5.8), — текст мелкий.
            className="min-w-0 flex-1 py-3 text-right text-[0.7rem] font-medium uppercase tracking-[0.16em] text-accent"
          >
            Сообщить, если освободится
          </a>
        </div>
      )}
    </section>
  );
}
