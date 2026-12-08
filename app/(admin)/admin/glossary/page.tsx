import Link from "next/link";
import { listAdminGlossary } from "@/lib/queries/admin-reference";
import { REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { indexReasons } from "@/lib/admin/reference";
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
      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-left text-stone-600">
            <tr>
              <th className="px-4 py-2 font-medium">Термин</th>
              <th className="px-4 py-2 font-medium">Статус</th>
              <th className="px-4 py-2 font-medium">Источников</th>
              <th className="px-4 py-2 font-medium">Поиск</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {terms.map((t) => {
              const reasons = indexReasons({ textLength: t.body_length, sourceCount: t.source_count });
              return (
                <tr key={t.id} data-term-row={t.slug} className="hover:bg-stone-50">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/glossary/${t.id}/edit`} className="font-medium hover:underline">
                      {t.term_ru}
                    </Link>
                    <span className="ml-2 text-xs text-stone-600">/{t.slug}</span>
                  </td>
                  <td className="px-4 py-2.5 text-stone-600">{REFERENCE_STATUSES[t.status]}</td>
                  <td className="px-4 py-2.5 text-stone-600">{t.source_count}</td>
                  <td className="px-4 py-2.5 text-stone-600">
                    {reasons.length === 0 ? "индексируется" : <span title={reasons.join("; ")}>закрыт ({reasons.length})</span>}
                  </td>
                </tr>
              );
            })}
            {terms.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-stone-600">
                  Терминов пока нет.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
