import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import { isSignedOut } from "@/lib/supabase/auth-errors";
import { ADMIN_PATH_HEADER } from "@/lib/admin/request-path";
import { safeNextPath } from "@/lib/safe-next-path";

export interface AdminUser {
  id: string;
  email: string | null;
  role: string;
  full_name: string | null;
  totpEnabled: boolean;
}

/**
 * Кто открыл админку:
 * - `admin` — владелец или менеджер;
 * - `mfa` — Auth сообщает о подключённом факторе, требуется подтвердить вход;
 * - `signed-out` — нет сессии (4xx от Auth: нет сессии, токен истёк или подделан);
 * - `forbidden` — вошёл, но роли админа нет (или нет строки профиля);
 * - `error` — Auth или БД не ответили (сеть, 5xx, сбой чтения профиля). Это не «нет роли»: админка
 *   показывает «Не удалось загрузить данные», а не форму входа (W1-D2). Сбой — в журнал (scope, code).
 */
export type AdminGate =
  | { kind: "admin"; admin: AdminUser }
  | { kind: "mfa"; factors: { id: string; label: string }[] }
  | { kind: "signed-out" }
  | { kind: "forbidden"; email: string | null }
  | { kind: "error" };

/**
 * Один ответ на запрос (React `cache`): layout и страница рендерятся параллельно и оба спрашивают
 * гейт — Auth и профиль читаются один раз.
 */
export const getAdminGate = cache(async function getAdminGate(): Promise<AdminGate> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError && !isSignedOut(authError)) {
    logError("getAdminUser failed", { scope: "getAdminUser", code: errorCode(authError) });
    return { kind: "error" };
  }
  if (!user) return { kind: "signed-out" };

  // Факторы берём из свежего ответа Auth, а не из сохранённой копии пользователя.
  // Так код потребуется даже в сеансе, открытом до подключения второго фактора.
  const verified = user.factors?.filter((factor) => factor.status === "verified") ?? [];
  const totp = verified.filter((factor) => factor.factor_type === "totp");
  if (verified.length) {
    const { data, error } = await supabase.auth.getClaims();
    if (error || data?.claims.sub !== user.id) {
      logError("getAdminUser failed", { scope: "adminClaims", code: errorCode(error) });
      return { kind: "error" };
    }
    if (data.claims.aal !== "aal2") {
      return {
        kind: "mfa",
        factors: totp.map((factor, i) => ({
          id: factor.id,
          label: factor.friendly_name || `Приложение ${i + 1}`,
        })),
      };
    }
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    logError("getAdminUser failed", { scope: "getAdminUser", code: errorCode(profileError) });
    return { kind: "error" };
  }

  const role = (profile as { role?: string } | null)?.role;
  if (role !== "owner" && role !== "manager") return { kind: "forbidden", email: user.email ?? null };

  return {
    kind: "admin",
    admin: {
      id: user.id,
      email: user.email ?? null,
      role,
      totpEnabled: totp.length > 0,
      full_name: (profile as { full_name?: string } | null)?.full_name ?? null,
    },
  };
});

/** Returns the current admin (owner/manager) or null. Любой сбой — null (закрыто), сбои — в журнал. */
export async function getAdminUser(): Promise<AdminUser | null> {
  const gate = await getAdminGate();
  return gate.kind === "admin" ? gate.admin : null;
}

/**
 * Запрошенная страница админки (заголовок ставит proxy.ts) — для `next` на странице входа. Только
 * путь этого сайта (`safeNextPath`), иначе /admin.
 */
export async function adminRequestPath(): Promise<string> {
  return safeNextPath((await headers()).get(ADMIN_PATH_HEADER));
}

/** Адрес входа с возвратом на запрошенную страницу админки. */
export const loginHref = (next: string): string => `/login?next=${encodeURIComponent(next)}`;
export const verifyHref = (next: string): string => `/login/verify?next=${encodeURIComponent(next)}`;

/**
 * Первая строка каждой страницы админки — до любого чтения данных. Layout и страница рендерятся
 * параллельно, и всё, что отрисовала страница, уходит в RSC-ответ, даже если layout её не показал:
 * без роли (или при сбое проверки) страница не рендерит ничего — экран «нет доступа» / «Не удалось
 * загрузить данные» рисует layout, ответ у всех страниц одинаковый (200). Без сессии — на вход с
 * запрошенной страницей в `next`.
 */
export async function adminPageGuard(): Promise<AdminUser | null> {
  const gate = await getAdminGate();
  if (gate.kind === "signed-out") redirect(loginHref(await adminRequestPath()));
  if (gate.kind === "mfa") redirect(verifyHref(await adminRequestPath()));
  return gate.kind === "admin" ? gate.admin : null;
}

/** Отказ в доступе к server action или route handler админки. */
export class AdminAccessError extends Error {
  constructor(readonly reason: "forbidden" | "owner-only") {
    super(reason);
    this.name = "AdminAccessError";
  }
}

/**
 * Для server actions и route handlers: владелец или менеджер, иначе исключение.
 * Проверка страницы на actions не распространяется (Next 16, data-security.md) —
 * вызывать в каждом.
 */
export async function ensureAdmin(): Promise<AdminUser> {
  const admin = await getAdminUser();
  if (!admin) throw new AdminAccessError("forbidden");
  return admin;
}

/** Только владелец: выгрузки ПДн и удаление подписчиков. */
export async function ensureOwner(): Promise<AdminUser> {
  const admin = await ensureAdmin();
  if (admin.role !== "owner") throw new AdminAccessError("owner-only");
  return admin;
}
