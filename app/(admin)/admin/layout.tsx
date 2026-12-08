import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { adminRequestPath, getAdminGate, loginHref } from "@/lib/supabase/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { AnalyticsGuard } from "@/components/admin/AnalyticsGuard";
import { GateRetry } from "@/components/admin/GateRetry";
import { LoadErrorBox } from "@/components/admin/LoadErrorBox";
import { ADMIN_ROLE_LABEL } from "@/lib/admin/labels";
import { signOut } from "./actions";

/** У каждой страницы админки свой заголовок вкладки; в индекс админка не попадает (C-19). */
export const metadata: Metadata = {
  title: { template: "%s — админка RELIQUA", default: "Админка RELIQUA" },
  robots: { index: false, follow: false },
};

/**
 * Обычная ссылка, не <Link>: витрина открывается новым документом, и её счётчики не попадают в
 * документ, куда «Назад» вернёт админку.
 */
function SiteLink({ className }: { className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/" className={className}>
      ← На сайт
    </a>
  );
}

/** «Выйти». `next` — куда вернуться после следующего входа (экран «нет доступа»). */
function SignOutButton({ className, next }: { className: string; next?: string }) {
  return (
    <form action={signOut}>
      {next && <input type="hidden" name="next" value={next} />}
      <button type="submit" className={className}>
        Выйти
      </button>
    </form>
  );
}

/** Корень админки и входа: Вебвизор не пишет текст (заявки с ПДн), страж счётчиков на месте. */
function Shell({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    // ym-hide-content: Вебвизор не пишет текст админки (заявки с ПДн), даже если
    // счётчик витрины оказался в документе до перезагрузки стража.
    <div className={`ym-hide-content min-h-screen bg-stone-100 ${className}`}>
      <AnalyticsGuard />
      {children}
    </div>
  );
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gate = await getAdminGate();
  if (gate.kind === "signed-out") redirect(loginHref(await adminRequestPath()));

  // Вошёл без роли админа: понятный отказ и «Выйти», без меню и данных (C-15). После выхода
  // вход вернёт на запрошенную страницу.
  if (gate.kind === "forbidden") {
    return (
      <Shell className="flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold">У этой учётной записи нет доступа к админке</h1>
          <p className="mt-2 text-sm text-stone-600">
            Вы вошли как <span className="font-medium text-stone-900">{gate.email ?? "—"}</span>. Выйдите и
            войдите учётной записью владельца или менеджера.
          </p>
          <div className="mt-5 flex items-center gap-4">
            <SignOutButton
              next={await adminRequestPath()}
              className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
            />
            <SiteLink className="text-sm text-stone-600 hover:text-stone-900" />
          </div>
        </div>
      </Shell>
    );
  }

  // Auth или БД не ответили — это не «нет роли» (W1-D2): не вход, а экран сбоя с повтором.
  if (gate.kind === "error") {
    return (
      <Shell className="flex items-center justify-center px-4">
        <LoadErrorBox>
          <GateRetry />
        </LoadErrorBox>
      </Shell>
    );
  }

  const admin = gate.admin;
  const role = ADMIN_ROLE_LABEL[admin.role] ?? admin.role;

  return (
    <Shell className="flex flex-col md:flex-row">
      {/* Mobile top bar: «← На сайт» и «Выйти» под рукой и на телефоне (C-06). */}
      <header className="border-b border-stone-200 bg-white md:hidden">
        <div className="flex items-center gap-3 px-4 pt-3">
          <Link href="/admin" className="shrink-0 font-semibold">
            RELIQUA
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-4 text-sm text-stone-600">
            <SiteLink className="inline-flex min-h-6 items-center hover:text-stone-900" />
            <SignOutButton className="inline-flex min-h-6 items-center hover:text-stone-900" />
          </div>
        </div>
        {/* min-w-0: меню прокручивается само, а не раздвигает страницу вбок
            (на 390 px документ был шириной 874 px). */}
        <div className="min-w-0 px-2 pb-2 pt-1">
          <AdminNav orientation="top" />
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-stone-200 bg-white p-4 md:flex">
        <Link href="/admin" className="text-lg font-semibold">
          RELIQUA · админ
        </Link>
        <AdminNav orientation="side" />
        <div className="mt-auto border-t border-stone-200 pt-4 text-xs text-stone-600">
          <p className="truncate">{admin.email}</p>
          <p className="mb-2">Роль: {role}</p>
          <div className="flex gap-3">
            <SiteLink className="hover:text-stone-900" />
            <SignOutButton className="hover:text-stone-900" />
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-x-auto p-4 md:p-6">{children}</main>
    </Shell>
  );
}
