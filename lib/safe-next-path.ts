/** Адрес возврата после входа. Модуль без импортов: его тянет страница /login. */
export const DEFAULT_NEXT = "/admin";

// Фиктивный origin: разбираем `next` так же, как это сделает браузер при router.push.
const BASE = "https://reliqua.invalid";

/**
 * Только путь на этом же сайте, иначе /admin. Строковых проверок префикса мало:
 * парсер URL выбрасывает \t \n \r ("/\t/evil.com" → "//evil.com") и нормализует
 * точки ("/.//evil.com" → путь "//evil.com"), поэтому проверяем результат разбора.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return DEFAULT_NEXT;
  let url: URL;
  try {
    url = new URL(next, BASE);
  } catch {
    return DEFAULT_NEXT;
  }
  if (url.origin !== BASE) return DEFAULT_NEXT;
  const path = url.pathname + url.search + url.hash;
  if (path.startsWith("//") || path.startsWith("/\\")) return DEFAULT_NEXT;
  return path;
}
