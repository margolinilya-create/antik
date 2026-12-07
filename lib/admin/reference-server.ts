import "server-only";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureAdmin, type AdminUser } from "@/lib/supabase/auth";
import { isExpectedFailure, referenceSaveError } from "@/lib/admin/errors";
import type { ReferencePaths } from "@/lib/admin/reference";
import { countryByCode } from "@/lib/reference/countries";
import { fieldErrorsOf } from "@/lib/validation/text";
import { pingIndexNow } from "@/lib/indexnow";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Общее для действий справочника марок (марки, надписи, источники, фабрики): доступ, ошибки,
// ревалидация. Конвенции — CLAUDE.md §10: в журнал только { scope, code }, ожидаемые отказы — нет.

export type ServerClient = Awaited<ReturnType<typeof createClient>>;
export interface AdminSession {
  supabase: ServerClient;
  user: AdminUser;
}

export const NO_ACCESS: ActionState = { error: "Нет доступа" };

/** null — нет доступа (не админ или сессия истекла). */
export async function adminSession(): Promise<AdminSession | null> {
  try {
    const user = await ensureAdmin();
    return { user, supabase: await createClient() };
  } catch {
    return null;
  }
}

/** Ошибки Zod: тексты у полей; одно поле — его текст и у кнопки, несколько — сводка. */
export function invalid(issues: readonly { path: readonly PropertyKey[]; message: string }[]): ActionState {
  const fieldErrors = fieldErrorsOf(issues);
  const messages = Object.values(fieldErrors);
  const error = messages.length === 1 ? messages[0] : `Проверьте отмеченные поля (${messages.length}).`;
  return { error, fieldErrors };
}

/** Отказ записи: понятный текст (и поле), неожиданный сбой — в журнал. */
export function failed(scope: string, error: unknown): ActionState {
  const code = errorCode(error);
  if (!isExpectedFailure(code)) logError(`${scope} failed`, { scope, code });
  const r = referenceSaveError(error);
  return r.field ? { error: r.error, fieldErrors: { [r.field]: r.error } } : { error: r.error };
}

/** Сбой чтения, от которого зависит действие: действие останавливается, сбой — в журнал. */
export function readFailed(scope: string, error: unknown): ActionState {
  logError(`${scope} failed`, { scope, code: errorCode(error) });
  return { error: "Сбой сервера — изменения не сохранены. Попробуйте ещё раз." };
}

export function applyPaths(paths: ReferencePaths): void {
  // Шаблон с динамическим сегментом Next 16 сбрасывает только с type: "page" (доки revalidatePath).
  for (const p of paths.revalidate) {
    if (p.includes("[")) revalidatePath(p, "page");
    else revalidatePath(p);
  }
  // Пинг — после ответа: ошибки IndexNow только в лог (lib/indexnow.ts).
  if (paths.ping.length > 0) after(() => pingIndexNow(paths.ping));
}

/** Встроенная строка PostgREST: объект или массив из одного (типы supabase-js не различают). */
export function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

export const countrySlugs = (...codes: (string | null | undefined)[]): string[] => [
  ...new Set(codes.map((c) => countryByCode(c)?.slug).filter((s): s is string => Boolean(s))),
];
