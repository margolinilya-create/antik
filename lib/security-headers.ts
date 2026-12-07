/** Страницу нельзя открыть во фрейме (кликджекинг). */
const NO_FRAMES = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

/**
 * Заголовки безопасности для headers() в next.config.ts. nosniff — везде.
 * Фреймы запрещены только в админке и на входе: витрину во фрейме открывают
 * карта кликов и Вебвизор Метрики.
 */
export function securityHeaders() {
  return [
    { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }] },
    { source: "/admin/:path*", headers: NO_FRAMES },
    { source: "/login", headers: NO_FRAMES },
  ];
}
