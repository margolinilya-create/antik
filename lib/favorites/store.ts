"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { isItemListRow, isRecord, safeLocalStorage } from "@/lib/client-storage";
import type { FavoritesRefreshResult } from "./refresh";
import type { ItemListRow } from "@/types/database";

interface FavState {
  items: ItemListRow[];
  missingSlugs: string[];
  toggle: (item: ItemListRow) => void;
  remove: (slug: string) => void;
  has: (slug: string) => boolean;
  applyRefresh: (checkedSlugs: readonly string[], result: FavoritesRefreshResult) => void;
}

export const useFavorites = create<FavState>()(
  persist(
    (set, get) => ({
      items: [],
      missingSlugs: [],
      toggle: (item) =>
        set((s) => ({
          items: s.items.some((i) => i.slug === item.slug)
            ? s.items.filter((i) => i.slug !== item.slug)
            : [item, ...s.items],
          missingSlugs: s.missingSlugs.filter((slug) => slug !== item.slug),
        })),
      remove: (slug) => set((s) => ({
        items: s.items.filter((i) => i.slug !== slug),
        missingSlugs: s.missingSlugs.filter((value) => value !== slug),
      })),
      has: (slug) => get().items.some((i) => i.slug === slug),
      applyRefresh: (checkedSlugs, result) => set((s) => {
        const checked = new Set(checkedSlugs);
        const fresh = new Map(result.items.map((item) => [item.slug, item]));
        const missing = new Set(result.missingSlugs);
        const previouslyMissing = new Set(s.missingSlugs);
        return {
          // Merge into the current selection: never resurrect removals or drop new additions.
          items: s.items.map((item) => checked.has(item.slug) ? fresh.get(item.slug) ?? item : item),
          missingSlugs: s.items
            .filter((item) => checked.has(item.slug) ? missing.has(item.slug) : previouslyMissing.has(item.slug))
            .map((item) => item.slug),
        };
      }),
    }),
    {
      name: "antik-favorites",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({ items: state.items, missingSlugs: state.missingSlugs }),
      merge: (persisted, current) => {
        if (!isRecord(persisted)) return current;
        const items = Array.isArray(persisted.items) ? persisted.items.filter(isItemListRow) : [];
        const selected = new Set(items.map((item) => item.slug));
        const missingSlugs = Array.isArray(persisted.missingSlugs)
          ? persisted.missingSlugs.filter((slug): slug is string => typeof slug === "string" && selected.has(slug))
          : [];
        return { ...current, items, missingSlugs };
      },
    },
  ),
);

