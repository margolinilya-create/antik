import { headword } from "./related";
import { normalizeKnowledgeText } from "./brands";

/** A parenthetical synonym must not hide a headword such as «Кобальт». */
export function rankMatches<T>(query: string, rows: T[], names: (row: T) => (string | null)[]) {
  const needle = normalizeKnowledgeText(query);
  const exact: T[] = [];
  const rest: T[] = [];
  for (const row of rows) {
    const matches = needle && names(row).some(value => value && [value, headword(value)]
      .some(name => normalizeKnowledgeText(name) === needle));
    (matches ? exact : rest).push(row);
  }
  return { rows: [...exact, ...rest], exact: exact.length > 0 };
}
