import type { Metadata } from "next";
import { formatDateMsk } from "@/lib/format";
import Link from "next/link";
import { listAdminJournal } from "@/lib/queries/admin-journal";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Журнал" };

export const dynamic = "force-dynamic";

export default async function AdminJournalPage() {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const posts = await listAdminJournal();
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Журнал</h1>
        <Link href="/admin/journal/new" className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Новая статья
        </Link>
      </div>
      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-left text-stone-600">
            <tr>
              <th className="px-4 py-2 font-medium">Статья</th>
              <th className="px-4 py-2 font-medium">Статус</th>
              <th className="px-4 py-2 font-medium">Изменена</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {posts.map((p) => (
              <tr key={p.id} data-journal-row={p.slug} className="hover:bg-stone-50">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/journal/${p.id}/edit`} className="font-medium hover:underline">{p.title_ru}</Link>
                  <span className="ml-2 text-xs text-stone-600">/{p.slug}</span>
                  {p.is_featured && <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 text-[11px] text-stone-600">в топе</span>}
                </td>
                <td className="px-4 py-2.5 text-stone-600">
                  {p.published_at ? `На сайте с ${formatDateMsk(p.published_at)}` : "Черновик"}
                </td>
                <td className="px-4 py-2.5 text-stone-600">{formatDateMsk(p.updated_at)}</td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-stone-600">Статей пока нет.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
