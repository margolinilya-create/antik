import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";

export interface AdminUser {
  id: string;
  email: string | null;
  role: string;
  full_name: string | null;
}

/**
 * 4xx от Auth — «не вошёл»: нет сессии (AuthSessionMissingError, 400), токен истёк или подделан
 * (AuthApiError 401/403), сессия завершена. Сеть (AuthRetryableFetchError, status 0), 5xx и ответ
 * без статуса (AuthUnknownError) — сбой сервера: о нём владелец должен узнать из журнала.
 */
function isSignedOut(error: { status?: number }): boolean {
  return typeof error.status === "number" && error.status >= 400 && error.status < 500;
}

/** Returns the current admin (owner/manager) or null. Любой сбой — null (закрыто), сбои — в журнал. */
export async function getAdminUser(): Promise<AdminUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError && !isSignedOut(authError)) {
    logError("getAdminUser failed", { scope: "getAdminUser", code: errorCode(authError) });
  }
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) logError("getAdminUser failed", { scope: "getAdminUser", code: errorCode(profileError) });

  const role = (profile as { role?: string } | null)?.role;
  if (role !== "owner" && role !== "manager") return null;

  return {
    id: user.id,
    email: user.email ?? null,
    role,
    full_name: (profile as { full_name?: string } | null)?.full_name ?? null,
  };
}

/** Guard for admin pages — redirects to /login if not an admin. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdminUser();
  if (!admin) redirect("/login?next=/admin");
  return admin;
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
