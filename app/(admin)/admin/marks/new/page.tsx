import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/auth";
import { listFactoryOptions } from "@/lib/queries/admin-reference";
import { MarkForm } from "@/components/admin/reference/MarkForm";

export const dynamic = "force-dynamic";

export default async function NewMarkPage() {
  await requireAdmin();
  const factories = await listFactoryOptions();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Новая марка</h1>
        <Link href="/admin/marks" className="text-sm text-stone-500 hover:text-stone-900">
          ← Все марки
        </Link>
      </div>
      <p className="text-sm text-stone-500">
        Сначала поля марки; источники, фото, надписи и заметки — после создания. Новая марка — черновик, на сайте её нет.
      </p>
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <MarkForm factories={factories} />
      </section>
    </div>
  );
}
