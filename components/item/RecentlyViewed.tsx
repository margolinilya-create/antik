"use client";

import { useEffect, useState } from "react";
import { ItemCard } from "@/components/catalog/ItemCard";
import { isItemListRow, readStoredArray, writeStored } from "@/lib/client-storage";
import type { ItemListRow } from "@/types/database";

const KEY = "antik-recent";
const MAX = 8;

/** Records the current item to localStorage and renders previously-viewed ones. */
export function RecentlyViewed({ current }: { current: ItemListRow }) {
  const [items, setItems] = useState<ItemListRow[]>([]);

  useEffect(() => {
    // Хранилище бывает испорчено, запрещено или переполнено — карточка предмета не падает (D6).
    const prev = readStoredArray(KEY).filter(isItemListRow);
    // Render the others BEFORE adding the current one (client-only localStorage
    // read on mount — intentionally setState in effect to avoid hydration drift).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(prev.filter((i) => i.slug !== current.slug).slice(0, 4));
    const next = [current, ...prev.filter((i) => i.slug !== current.slug)].slice(0, MAX);
    writeStored(KEY, next);
    // record once per item view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.slug]);

  if (items.length === 0) return null;

  return (
    <section className="catalog-section">
      <div className="mb-8 flex items-center gap-6">
        <h2 className="font-display text-xl font-medium tracking-tight">Вы недавно смотрели</h2>
        <div className="gold-rule flex-1" />
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
        {items.map((item) => (
          <ItemCard key={item.slug} item={item} />
        ))}
      </div>
    </section>
  );
}
