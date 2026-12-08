import Link from "next/link";
import { GlossaryForm } from "@/components/admin/reference/GlossaryForm";
import { listMaterialAndTechniqueOptions } from "@/lib/queries/admin-reference";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Новый термин" };

export default async function NewGlossaryTermPage() {
  if (!(await adminPageGuard())) return null;
  const { materials, techniques } = await listMaterialAndTechniqueOptions();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Новый термин</h1>
        <Link href="/admin/glossary" className="text-sm text-stone-600 hover:text-stone-900">
          ← Весь словарь
        </Link>
      </div>
      <p className="text-sm text-stone-600">Источники — после создания. Новый термин — черновик, на сайте его нет.</p>
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <GlossaryForm materials={materials} techniques={techniques} />
      </section>
    </div>
  );
}
