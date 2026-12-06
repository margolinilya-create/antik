const MAX_QUERY = 100;

/**
 * Поисковая строка админки → шаблон для `.ilike()`: `%`, `_` и `\` экранируются,
 * чтобы «100%» искало сто процентов, а не всё подряд. Пусто → null.
 */
export function likePattern(q: string | undefined | null): string | null {
  const s = (q ?? "").trim().slice(0, MAX_QUERY);
  if (!s) return null;
  return `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
