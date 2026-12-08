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

/**
 * Фильтр PostgREST `.or()` «любая из колонок похожа на запрос». Значение берётся в двойные кавычки:
 * без них запятая и скобки в запросе («Kister, (Scheibe)») ломают разбор фильтра и запрос падает.
 * Внутри кавычек `"` и `\` экранируются обратным слэшем (PostgREST снимает это экранирование,
 * экранирование LIKE из likePattern остаётся).
 */
export function orIlike(columns: readonly string[], q: string | undefined | null): string | null {
  const like = likePattern(q);
  if (!like) return null;
  const quoted = `"${like.replace(/["\\]/g, (c) => `\\${c}`)}"`;
  return columns.map((c) => `${c}.ilike.${quoted}`).join(",");
}
