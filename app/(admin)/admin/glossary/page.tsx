import { AdminRecordTable } from "@/components/admin/AdminRecordTable";
import Link from "next/link";
import { listAdminGlossary } from "@/lib/queries/admin-reference";
import { REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { IndexStatus } from "@/components/admin/reference/IndexStatus";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Словарь" };

export default async function AdminGlossaryPage() {
  if (!(await adminPageGuard())) return null;
  const terms = await listAdminGlossary();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Словарь <span className="ml-1 text-sm font-normal text-stone-600">{terms.length}</span>
        </h1>
        <Link href="/admin/glossary/new" className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Новый термин
        </Link>
      </div>
      <p className="text-sm text-stone-600">
        Термины фарфора для раздела «Словарь» на сайте: бисквит, глазурь, люстр… Источники общие со справочником марок.
      </p>
      <AdminRecordTable
        label="Словарь"
        rows={terms}
        rowAttributes={(t) => ({ "data-term-row": t.slug })}
        empty="Терминов пока нет."
        columns={[
          {
            title: "Термин",
            render: (t) => (
              <>
                <Link href={`/admin/glossary/${t.id}/edit`}>{t.term_ru}</Link>
                <small>/{t.slug}</small>
              </>
            ),
          },
          { title: "Статус", render: (t) => REFERENCE_STATUSES[t.status] },
          { title: "Источников", render: (t) => t.source_count },
          {
            title: "Индексация",
            render: (t) => <IndexStatus textLength={t.body_length} sourceCount={t.source_count} />,
          },
        ]}
      />
    </div>
  );
}
