/**
 * Обратный слэш в пути — сырой "\" или закодированный %5C. На Vercel такие адреса
 * доходили до лаунчера и давали 500 (MODULE_NOT_FOUND …/catalog%5C.js) или
 * дубль страницы (200 на /journal%5C). proxy.ts отвечает 308 на путь без них.
 */
const BACKSLASH = /%5c|\\/gi;

export function hasBackslash(pathname: string): boolean {
  return /%5c|\\/i.test(pathname);
}

/** Путь без обратных слэшей: повторные "/" склеены (никаких //host), хвостовой "/" снят. */
export function stripBackslashes(pathname: string): string {
  const clean = `/${pathname.replace(BACKSLASH, "")}`.replace(/\/{2,}/g, "/");
  return clean.length > 1 ? clean.replace(/\/+$/, "") || "/" : clean;
}
