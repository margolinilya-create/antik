import Link from "next/link";
import { ClueForm } from "@/components/admin/reference/ClueForm";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Новая надпись" };

export default async function NewCluePage() {
  if (!(await adminPageGuard())) return null;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Новая надпись</h1>
        <Link href="/admin/clues" className="text-sm text-stone-600 hover:text-stone-900">
          ← Все надписи
        </Link>
      </div>
      <p className="text-sm text-stone-600">Источники — после создания. Новая надпись — черновик, на сайте её нет.</p>
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <ClueForm />
      </section>
    </div>
  );
}
