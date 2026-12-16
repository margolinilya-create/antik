import type { NextConfig } from "next";
import { env } from "./lib/env";
import { vercelNoindexHeaders } from "./lib/seo/robots";
import { securityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
  // Только публичные адреса. Playwright сверяет их с манифестом готовой сборки.
  env: {
    RELIQUA_BUILD_API: env.supabaseUrl,
    RELIQUA_BUILD_STORAGE: env.supabaseStorageUrl,
  },
  images: {
    // Фото предметов загрузчик отдаёт с домена сайта: /media/w<ширина>/<путь> —
    // route handler app/media/[...path] берёт трансформацию из Supabase Storage
    // (render endpoint, resize=contain). Встроенный оптимизатор — только для файлов из public/;
    // remotePatterns пуст, поэтому чужие адреса /_next/image отклоняет (400).
    loaderFile: "./lib/images/loader.ts",
    formats: ["image/avif", "image/webp"],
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
