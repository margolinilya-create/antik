/** robots.txt: Clean-param понимает только Яндекс, остальные роботы строку игнорируют. */
export function buildRobotsTxt(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, "");
  return [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /api",
    "Disallow: /cart",
    "Disallow: /login",
    "Allow: /",
    "",
    "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&fbclid&_openstat&from",
    "Clean-param: sort /catalog",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");
}

/** Копии сайта на *.vercel.app не индексируем, когда у сайта есть свой домен. */
export function vercelNoindexHeaders(siteUrl: string) {
  const host = new URL(siteUrl).hostname;
  if (host.endsWith(".vercel.app") || host === "localhost" || host === "127.0.0.1") return [];
  return [
    {
      source: "/:path*",
      has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }],
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    },
  ];
}
