type Orderable = { is_primary?: boolean | null; sort_order?: number | null };

/** Порядок фото как в админке: обложка первой, затем sort_order. Сортировка устойчивая, вход не мутируется. */
export function orderImages<T extends Orderable>(images: readonly T[]): T[] {
  return [...images].sort(
    (a, b) => Number(!!b.is_primary) - Number(!!a.is_primary) || (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}

/** Сдвиг на одну позицию; null — двигать некуда или id не из списка. Вход не мутируется. */
export function moveId(ids: readonly string[], id: string, dir: "up" | "down"): string[] | null {
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  const next = [...ids];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
