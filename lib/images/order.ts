type Orderable = { is_primary?: boolean | null; sort_order?: number | null };

/** Порядок фото как в админке: обложка первой, затем sort_order. Сортировка устойчивая, вход не мутируется. */
export function orderImages<T extends Orderable>(images: readonly T[]): T[] {
  return [...images].sort(
    (a, b) => Number(!!b.is_primary) - Number(!!a.is_primary) || (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}
