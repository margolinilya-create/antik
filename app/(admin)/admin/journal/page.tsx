import { AdminRecordTable } from "@/components/admin/AdminRecordTable";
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
      <AdminRecordTable
        label="Журнал"
        rows={posts}
        rowAttributes={(p) => ({ "data-journal-row": p.slug })}
        empty="Статей пока нет."
        columns={[
          {
            title: "Статья",
            render: (p) => (
              <>
                <Link href={`/admin/journal/${p.id}/edit`}>{p.title_ru}</Link>
                {p.is_featured && <span className="ml-2 text-xs text-stone-600">в топе</span>}
                <small>/{p.slug}</small>
              </>
            ),
          },
          {
            title: "Статус",
            render: (p) => p.published_at ? `На сайте с ${formatDateMsk(p.published_at)}` : "Черновик",
          },
          { title: "Изменена", render: (p) => formatDateMsk(p.updated_at) },
        ]}
      />
    </div>
  );
}
