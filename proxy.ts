import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";
import { hasBackslash, stripBackslashes } from "@/lib/backslash-path";
import { REDIRECTABLE, findRedirect, redirectLocation } from "@/lib/redirects";
import { isSignedOut } from "@/lib/supabase/auth-errors";
import { ADMIN_PATH_HEADER } from "@/lib/admin/request-path";

/**
 * 0. Обратный слэш в пути (\ или %5C) — 308 на адрес без него (прод-баг на Vercel:
 *    500 или дубль страницы, см. lib/backslash-path.ts).
 * 1. Старые адреса (смена slug, архив) отвечают 308 на актуальный. Это сделано
 *    здесь, а не в страницах: до рендера (308 без стриминга) и с кешем карты.
 *    Корневого app/loading.tsx больше нет: он делал ответ 200 до notFound().
 * 2. Для /admin обновляет cookie сессии Supabase и пускает только с сессией.
 *    Полная проверка роли — в layout админки; здесь лишь наличие сессии. Путь страницы уходит
 *    в layout заголовком `x-admin-path` (для `next` на входе); значение от клиента затирается.
 *    Auth не ответил (сеть, 5xx) — не «вышел»: пропускаем, layout покажет «Не удалось загрузить».
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (hasBackslash(pathname)) {
    const url = request.nextUrl.clone(); // query сохраняется
    url.pathname = stripBackslashes(pathname);
    return NextResponse.redirect(url, 308);
  }

  // Заголовок запроса для layout админки — только наш: присланный клиентом удаляется.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(ADMIN_PATH_HEADER);
  // С query: фильтры страницы (`?type=question`) сохраняются в `next`; layout проверяет `safeNextPath`.
  if (pathname.startsWith("/admin")) requestHeaders.set(ADMIN_PATH_HEADER, pathname + request.nextUrl.search);
  const next = () => NextResponse.next({ request: { headers: requestHeaders } });

  let response = next();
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
        // Cookie, обновлённые для этого запроса, — и в заголовок Cookie, который увидит layout.
        requestHeaders.set("cookie", request.cookies.toString());
        response = next();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (request.nextUrl.pathname.startsWith("/admin") && !user && (!error || isSignedOut(error))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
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
