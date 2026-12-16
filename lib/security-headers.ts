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
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Content-Security-Policy-Report-Only",
          value: "object-src 'none'; base-uri 'self'; form-action 'self'; report-uri /api/csp-report",
        },
      ],
    },
    { source: "/admin/:path*", headers: NO_FRAMES },
    { source: "/login/:path*", headers: NO_FRAMES },
  ];
}
