"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { isRecord, safeLocalStorage } from "@/lib/client-storage";
import type { Currency } from "@/types/database";

export interface CartItem {
  slug: string;
  title: string;
  price: number | null;
  currency: Currency;
  price_on_request: boolean;
  image?: string | null;
}

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (slug: string) => void;
  clear: () => void;
  has: (slug: string) => boolean;
}

/** Запись корзины, которую витрина нарисует без ошибки; прочее из хранилища отбрасывается (D7). */
export function isCartItem(v: unknown): v is CartItem {
  return (
    isRecord(v) &&
    typeof v.slug === "string" &&
    v.slug !== "" &&
    typeof v.title === "string" &&
    (v.price === null || typeof v.price === "number") &&
    typeof v.price_on_request === "boolean" &&
    (v.image === undefined || v.image === null || typeof v.image === "string")
  );
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) =>
        set((s) =>
          s.items.some((i) => i.slug === item.slug)
            ? s
            : { items: [...s.items, item] },
        ),
      remove: (slug) =>
        set((s) => ({ items: s.items.filter((i) => i.slug !== slug) })),
      clear: () => set({ items: [] }),
      has: (slug) => get().items.some((i) => i.slug === slug),
    }),
    {
      name: "antik-cart",
      // Квота и запрет хранилища не роняют «Приобрести»: корзина живёт в памяти.
      storage: createJSONStorage(() => safeLocalStorage),
      // Испорченное хранилище (items не массив, мусор в списке) не роняет страницу.
      merge: (persisted, current) => {
        if (!isRecord(persisted)) return current;
        const items = new Map<string, CartItem>();
        if (Array.isArray(persisted.items)) {
          for (const item of persisted.items) {
            if (isCartItem(item) && !items.has(item.slug)) items.set(item.slug, item);
          }
        }
        return { ...current, items: [...items.values()] };
      },
    },
  ),
);
