import Link from "next/link";
import { listAdminClues } from "@/lib/queries/admin-reference";
import { CONFIDENCE, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { formatYears } from "@/lib/reference/years";
import { indexReasons } from "@/lib/admin/reference";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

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
      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-left text-stone-600">
            <tr>
              <th className="px-4 py-2 font-medium">Надпись</th>
              <th className="px-4 py-2 font-medium">Годы</th>
              <th className="px-4 py-2 font-medium">Статус</th>
              <th className="px-4 py-2 font-medium">Достоверность</th>
              <th className="px-4 py-2 font-medium">Поиск</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {clues.map((c) => {
              const reasons = indexReasons({ textLength: c.explanation_length, sourceCount: c.source_count });
              return (
                <tr key={c.id} data-clue-row={c.slug} className="hover:bg-stone-50">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/clues/${c.id}/edit`} className="font-medium hover:underline">
                      {c.phrase}
                    </Link>
                    <span className="ml-2 text-xs text-stone-600">/{c.slug}</span>
                  </td>
                  <td className="px-4 py-2.5 text-stone-600">{formatYears(c.year_from, c.year_to)}</td>
                  <td className="px-4 py-2.5 text-stone-600">{REFERENCE_STATUSES[c.status]}</td>
                  <td className="px-4 py-2.5 text-stone-600">{CONFIDENCE[c.confidence].label}</td>
                  <td className="px-4 py-2.5 text-stone-600">
                    {reasons.length === 0 ? "индексируется" : <span title={reasons.join("; ")}>закрыта ({reasons.length})</span>}
                  </td>
                </tr>
              );
            })}
            {clues.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-stone-600">
                  Надписей пока нет.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
