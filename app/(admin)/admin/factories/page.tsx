import { AdminRecordTable } from "@/components/admin/AdminRecordTable";
import Link from "next/link";
import { listAdminFactories } from "@/lib/queries/admin-reference";
import { countryByCode } from "@/lib/reference/countries";
import { MAKER_KINDS, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Фабрики" };

export default async function AdminFactoriesPage() {
  if (!(await adminPageGuard())) return null;
  const factories = await listAdminFactories();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">
        Фабрики <span className="ml-1 text-sm font-normal text-stone-600">{factories.length}</span>
      </h1>
      <p className="text-sm text-stone-600">
        История, годы работы и источники указаны в карточке фабрики.{" "}
        <Link href="/admin/taxonomy#add-term-makers" className="underline underline-offset-2">
          Добавить фабрику в справочники
        </Link>
      </p>
      <AdminRecordTable
        label="Фабрики"
        rows={factories}
        rowAttributes={(f) => ({ "data-factory-row": f.slug })}
        empty="Мастеров пока нет. Добавьте мастера в «Справочниках»."
        columns={[
          {
            title: "Фабрика",
            render: (f) => (
              <>
                <Link href={`/admin/factories/${f.id}`}>{f.name_ru}</Link>
                <small>/{f.slug}</small>
              </>
            ),
          },
          { title: "Вид", render: (f) => MAKER_KINDS[f.kind] ?? "—" },
          { title: "Страна", render: (f) => countryByCode(f.country_code)?.name_ru ?? "—" },
          { title: "Справочник", render: (f) => REFERENCE_STATUSES[f.reference_status] },
          {
            title: "Марок",
            render: (f) =>
              f.mark_count > 0 ? (
                <Link href={`/admin/marks?maker=${f.id}`} aria-label={`Марки фабрики «${f.name_ru}» (${f.mark_count})`}>
                  {f.mark_count}
                </Link>
              ) : 0,
          },
          { title: "В галерее", render: (f) => f.show_in_store ? "да" : "нет" },
        ]}
      />
    </div>
  );
}
