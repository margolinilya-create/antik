import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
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
}

/**
 * Кто открыл админку:
 * - `admin` — владелец или менеджер;
 * - `signed-out` — нет сессии (4xx от Auth: нет сессии, токен истёк или подделан);
 * - `forbidden` — вошёл, но роли админа нет (или нет строки профиля);
 * - `error` — Auth или БД не ответили (сеть, 5xx, сбой чтения профиля). Это не «нет роли»: админка
 *   показывает «Не удалось загрузить данные», а не форму входа (W1-D2). Сбой — в журнал (scope, code).
 */
export type AdminGate =
  | { kind: "admin"; admin: AdminUser }
  | { kind: "signed-out" }
  | { kind: "forbidden"; email: string | null }
  | { kind: "error" };

export async function getAdminGate(): Promise<AdminGate> {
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
      full_name: (profile as { full_name?: string } | null)?.full_name ?? null,
    },
  };
}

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

/**
 * Guard for admin pages. Без сессии — на вход с запрошенной страницей в `next`. Без роли админа (или
 * при сбое проверки) — 404 страницы: экран «нет доступа» / «не удалось загрузить» рисует layout, а
 * редирект на вход здесь гонял бы вошедшего по кругу.
 */
export async function requireAdmin(): Promise<AdminUser> {
  const gate = await getAdminGate();
  if (gate.kind === "signed-out") redirect(loginHref(await adminRequestPath()));
  if (gate.kind !== "admin") notFound();
  return gate.admin;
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
