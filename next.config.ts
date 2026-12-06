import type { NextConfig } from "next";
import { env } from "./lib/env";
import { vercelNoindexHeaders } from "./lib/seo/robots";
import { securityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
  images: {
    // Prefer AVIF (smaller) with WebP fallback for all optimized images.
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Supabase Storage (public objects + image transformations)
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/**" },
      // Локальный стек Supabase (e2e и визуальные тесты)
      { protocol: "http", hostname: "127.0.0.1", port: "54321", pathname: "/storage/v1/**" },
    ],
  },
  /**
   * Разделы, снятые с витрины. Постоянные редиректы вместо 404 — внешние
   * ссылки и выдача поисковиков переезжают на живые страницы.
   */
  async redirects() {
    return [
      // Оформление живёт в корзине; отдельного шага checkout больше нет.
      { source: "/checkout", destination: "/cart", permanent: true },
      // «Архив проданного» убран — сами страницы проданных предметов остались.
      { source: "/prodano", destination: "/catalog", permanent: true },
      // Кураторские подборки убраны целиком.
      { source: "/collection/:slug", destination: "/catalog", permanent: true },
    ];
  },
  // Заголовки безопасности (фреймы — только админка и вход); копии на *.vercel.app
  // не индексируем, когда у сайта свой домен.
  async headers() {
    return [...securityHeaders(), ...vercelNoindexHeaders(env.siteUrl)];
  },
};

export default nextConfig;
