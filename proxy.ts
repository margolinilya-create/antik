import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";
import { hasBackslash, stripBackslashes } from "@/lib/backslash-path";
import { REDIRECTABLE, findRedirect, redirectLocation } from "@/lib/redirects";

/**
 * 0. Обратный слэш в пути (\ или %5C) — 308 на адрес без него (прод-баг на Vercel:
 *    500 или дубль страницы, см. lib/backslash-path.ts).
 * 1. Старые адреса (смена slug, архив) отвечают 308 на актуальный. Это сделано
 *    здесь, а не в страницах: до рендера (308 без стриминга) и с кешем карты.
 *    Корневого app/loading.tsx больше нет: он делал ответ 200 до notFound().
 * 2. Для /admin обновляет cookie сессии Supabase и пускает только с сессией.
 *    Полная проверка роли — в layout админки; здесь лишь наличие сессии.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (hasBackslash(pathname)) {
    const url = request.nextUrl.clone(); // query сохраняется
    url.pathname = stripBackslashes(pathname);
    return NextResponse.redirect(url, 308);
  }

  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  if (REDIRECTABLE.test(pathname)) {
    const target = await findRedirect(pathname);
    // Только цель из белого списка и только на свой origin (query сохраняется): строка карты
    // не может увести на чужой сайт (QA D-02), даже если обошла CHECK в БД.
    const url = target ? redirectLocation(target, request.nextUrl) : null;
    if (!url) return NextResponse.next({ request });
    return NextResponse.redirect(url, 308);
  }

  const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (request.nextUrl.pathname.startsWith("/admin") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/item/:slug",
    "/category/:slug",
    "/era/:slug",
    "/maker/:slug",
    "/journal/:slug",
    // Любой путь с обратным слэшем (сырым или %5C) — только такие запросы, а не весь сайт.
    "/(.*(?:%5[Cc]|\\\\).*)",
  ],
};
