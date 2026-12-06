import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface AdminUser {
  id: string;
  email: string | null;
  role: string;
  full_name: string | null;
}

/** Returns the current admin (owner/manager) or null. */
export async function getAdminUser(): Promise<AdminUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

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
