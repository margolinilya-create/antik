import type { ItemStatus } from "@/types/database";
import { isUuid } from "./ids";

export const catalogStatuses: [ItemStatus, string][] = [
  ["in_stock", "В наличии"], ["reserved", "В резерве"], ["sold", "Продано"],
  ["draft", "Черновики"], ["archived", "Архив"],
];
export const catalogSorts = {
  updated: "По изменению", newest: "Сначала новые", oldest: "Сначала старые", title: "По названию",
};
export const catalogTasks = { photo: "Без фото", size: "Без размеров" };

export type CatalogFilters = {
  q?: string;
  status?: string;
  maker?: string;
  category?: string;
  task?: keyof typeof catalogTasks;
  sort?: keyof typeof catalogSorts;
  view?: "list";
};

export function parseCatalogFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const { status, q, maker, category, task, sort, view } = params;
  return {
    q: typeof q === "string" ? q.trim().slice(0, 100) : undefined,
    status: catalogStatuses.find(([key]) => key === status)?.[0],
    category: isUuid(category) ? category : undefined,
    maker: isUuid(maker) ? maker : undefined,
    task: task === "photo" || task === "size" ? task : undefined,
    sort: sort === "newest" || sort === "oldest" || sort === "title" ? sort : undefined,
    view: view === "list" ? view : undefined,
  };
}

// Ссылку возврата можно получить извне. Допускаются только списки админки, без переходов на другие хосты.
export function adminReturnPath(value: string | null): string | null {
  if (!value || value.length > 2400 || !/^\/admin(?:\/(?:items|inquiries|interests))?(?:[?#]|$)/.test(value)) return null;
  try {
    const url = new URL(value, "https://admin.invalid");
    if (!["/admin", "/admin/items", "/admin/inquiries", "/admin/interests"].includes(url.pathname)) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export function editItemPath(id: string, from: string) {
  return `/admin/items/${id}/edit?from=${encodeURIComponent(from + "#item-" + id)}`;
}
