/** Куки и ключи хранилища счётчиков: Метрика (`_ym*`), GA (`_ga*`, `_gid`). */
const COUNTER_KEY = /^(_ym|_ga|_gid)/;

/**
 * Отзыв согласия: удалить куки и ключи localStorage, которые оставили Метрика и
 * GA. Метрика и GA пишут куки на домен второго уровня (`.reliqua.ru`), поэтому
 * удаляем на всех родительских доменах и без домена.
 */
export function clearAnalyticsStorage(): void {
  const labels = location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < labels.length - 1; i++) domains.push(`; Domain=${labels.slice(i).join(".")}`);
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0];
    if (!COUNTER_KEY.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; Path=/; Max-Age=0${d}`;
  }
  try {
    for (const k of Object.keys(localStorage)) if (COUNTER_KEY.test(k)) localStorage.removeItem(k);
  } catch {
    // Хранилище закрыто — счётчики в него тоже не писали.
  }
}
