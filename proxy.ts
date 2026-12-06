import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";
import { REDIRECTABLE, findRedirect } from "@/lib/redirects";

/**
 * 1. Старые адреса (смена slug, архив) отвечают 308 на актуальный. Это сделано
 *    здесь, а не в страницах: корневой app/loading.tsx включает стриминг, и
 *    permanentRedirect() из страницы дал бы meta-тег вместо HTTP 308.
 * 2. Для /admin обновляет cookie сессии Supabase и пускает только с сессией.
 *    Полная проверка роли — в layout админки; здесь лишь наличие сессии.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const { pathname } = request.nextUrl;
  if (REDIRECTABLE.test(pathname)) {
    const target = await findRedirect(pathname);
    if (!target) return NextResponse.next({ request });
    const url = request.nextUrl.clone(); // query (utm и т.п.) сохраняется
    url.pathname = target;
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
  ],
};
