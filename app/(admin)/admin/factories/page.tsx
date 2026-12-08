import Link from "next/link";
import { listAdminFactories } from "@/lib/queries/admin-reference";
import { countryByCode } from "@/lib/reference/countries";
import { MAKER_KINDS, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function AdminFactoriesPage() {
  if (!(await adminPageGuard())) return null;
  const factories = await listAdminFactories();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">
        Фабрики <span className="ml-1 text-sm font-normal text-stone-600">{factories.length}</span>
      </h1>
      <p className="text-sm text-stone-600">
        Справочник фабрик для раздела «Марки»: история, страна, годы работы, владельцы и источники. Новую фабрику добавляют в
        «Справочниках» (мастера), там же — название и адрес.
      </p>
      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-left text-stone-600">
            <tr>
              <th className="px-4 py-2 font-medium">Фабрика</th>
              <th className="px-4 py-2 font-medium">Вид</th>
              <th className="px-4 py-2 font-medium">Страна</th>
              <th className="px-4 py-2 font-medium">Справочник</th>
              <th className="px-4 py-2 font-medium">Марок</th>
              <th className="px-4 py-2 font-medium">В галерее</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {factories.map((f) => (
              <tr key={f.id} data-factory-row={f.slug} className="hover:bg-stone-50">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/factories/${f.id}`} className="font-medium hover:underline">
                    {f.name_ru}
                  </Link>
                  <span className="ml-2 text-xs text-stone-600">/{f.slug}</span>
                </td>
                <td className="px-4 py-2.5 text-stone-600">{MAKER_KINDS[f.kind] ?? "—"}</td>
                <td className="px-4 py-2.5 text-stone-600">{countryByCode(f.country_code)?.name_ru ?? "—"}</td>
                <td className="px-4 py-2.5 text-stone-600">{REFERENCE_STATUSES[f.reference_status]}</td>
                <td className="px-4 py-2.5 text-stone-600">
                  {f.mark_count > 0 ? (
                    <Link href={`/admin/marks?maker=${f.id}`} className="hover:underline">
                      {f.mark_count}
                    </Link>
                  ) : (
                    0
                  )}
                </td>
                <td className="px-4 py-2.5 text-stone-600">{f.show_in_store ? "да" : "нет"}</td>
              </tr>
            ))}
            {factories.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-stone-600">
                  Мастеров пока нет — добавьте их в «Справочниках».
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
