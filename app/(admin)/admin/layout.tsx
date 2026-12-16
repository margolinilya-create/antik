import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { adminRequestPath, getAdminGate, loginHref, verifyHref } from "@/lib/supabase/auth";
import { AdminWordmark } from "@/components/admin/AdminWordmark";
import { AdminNav } from "@/components/admin/AdminNav";
import { AnalyticsGuard } from "@/components/admin/AnalyticsGuard";
import { GateRetry } from "@/components/admin/GateRetry";
import { LoadErrorBox } from "@/components/admin/LoadErrorBox";
import { ADMIN_ROLE_LABEL } from "@/lib/admin/labels";
import { AdminSearch } from "@/components/admin/AdminSearch";
import { getNewInquiryCount } from "@/lib/queries/admin";
import "./admin.css";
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
  if (gate.kind === "mfa") redirect(verifyHref(await adminRequestPath()));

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

  const name = admin.full_name?.trim() || admin.email || role;
  const initials = name.split(/\s+/).slice(0, 2).map((v) => v[0]).join("").toUpperCase();
  // Вспомогательный счётчик не должен блокировать всё меню при сбое БД.
  const count = await getNewInquiryCount().catch(() => undefined);
  const profile = (
    <Link href="/admin/security" prefetch={false} className="admin-profile">
      <span aria-hidden>{initials}</span>
      <div>
        <strong title={name}>{name}</strong>
        <small>Роль: {role}</small>
        <span className="mt-1 block text-xs font-semibold text-[#602438] underline underline-offset-2">Безопасность</span>
      </div>
    </Link>
  );
  const logo = (
    <Link href="/admin" className="admin-wordmark" aria-label="RELIQUA, обзор">
      <AdminWordmark />
    </Link>
  );
  return (
    <Shell className="admin-shell">
      <a href="#admin-main" className="skip-link">К содержанию</a>
      <aside className="admin-sidebar">
        {logo}
        <AdminNav orientation="side" count={count} />
        {profile}
      </aside>
      <div className="admin-content">
        <header className="admin-header">
          {logo}
          <AdminSearch />
          <SiteLink className="admin-site" />
          <SignOutButton className="admin-logout" />
        </header>
        <main className="admin-workspace" id="admin-main">{children}</main>
      </div>
      <AdminNav orientation="bottom" count={count} profile={profile} />
    </Shell>
  );
}
