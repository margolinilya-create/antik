import { AdminRecordTable } from "@/components/admin/AdminRecordTable";
import Link from "next/link";
import { listAdminClues } from "@/lib/queries/admin-reference";
import { CONFIDENCE, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { formatYears } from "@/lib/reference/years";
import { IndexStatus } from "@/components/admin/reference/IndexStatus";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Датирующие надписи" };

export default async function AdminCluesPage() {
  if (!(await adminPageGuard())) return null;
  const clues = await listAdminClues();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Датирующие надписи <span className="ml-1 text-sm font-normal text-stone-600">{clues.length}</span>
        </h1>
        <Link href="/admin/clues/new" className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Новая надпись
        </Link>
      </div>
      <p className="text-sm text-stone-600">
        «Made in Germany», «Bavaria», «Occupied Japan» — надписи, по которым датируют предмет независимо от фабрики.
      </p>
      <AdminRecordTable
        label="Датирующие надписи"
        rows={clues}
        rowAttributes={(c) => ({ "data-clue-row": c.slug })}
        empty="Надписей пока нет."
        columns={[
          {
            title: "Надпись",
            render: (c) => (
              <>
                <Link href={`/admin/clues/${c.id}/edit`}>{c.phrase}</Link>
                <small>/{c.slug}</small>
              </>
            ),
          },
          { title: "Годы", render: (c) => formatYears(c.year_from, c.year_to) },
          { title: "Статус", render: (c) => REFERENCE_STATUSES[c.status] },
          { title: "Достоверность", render: (c) => CONFIDENCE[c.confidence].label },
          {
            title: "Индексация",
            render: (c) => <IndexStatus textLength={c.explanation_length} sourceCount={c.source_count} />,
          },
        ]}
      />
    </div>
  );
}
