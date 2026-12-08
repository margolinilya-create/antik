import Link from "next/link";
import { requireAdmin, getAdminUser } from "@/lib/supabase/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { AnalyticsGuard } from "@/components/admin/AnalyticsGuard";
import { signOut } from "./actions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  const admin = await getAdminUser();

  return (
    // ym-hide-content: Вебвизор не пишет текст админки (заявки с ПДн), даже если
    // счётчик витрины оказался в документе до перезагрузки стража.
    <div className="ym-hide-content flex min-h-screen flex-col bg-stone-100 md:flex-row">
      <AnalyticsGuard />
      {/* Mobile top bar */}
      {/* min-w-0: меню сжимается до остатка строки и прокручивается само, а не раздвигает
          страницу вбок (на 390 px документ был шириной 874 px). */}
      <header className="flex items-center gap-3 border-b border-stone-200 bg-white px-4 py-3 md:hidden">
        <Link href="/admin" className="shrink-0 font-semibold">
          RELIQUA
        </Link>
        <div className="ml-auto min-w-0">
          <AdminNav orientation="top" />
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-stone-200 bg-white p-4 md:flex">
        <Link href="/admin" className="text-lg font-semibold">
          RELIQUA · админ
        </Link>
        <AdminNav orientation="side" />
        <div className="mt-auto border-t border-stone-200 pt-4 text-xs text-stone-500">
          <p className="truncate">{admin?.email}</p>
          <p className="mb-2 text-stone-500">Роль: {admin?.role}</p>
          <div className="flex gap-3">
            {/* Обычная ссылка, не <Link>: витрина открывается новым документом, и её
                счётчики не попадают в документ, куда «Назад» вернёт админку. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="hover:text-stone-900">
              ← На сайт
            </a>
            <form action={signOut}>
              <button type="submit" className="hover:text-stone-900">
                Выйти
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto p-4 md:p-6">{children}</main>
    </div>
  );
}
