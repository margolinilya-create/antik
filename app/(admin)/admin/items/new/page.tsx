import type { Metadata } from "next";
import { getTaxonomyOptions } from "@/lib/queries/admin";
import { ItemForm } from "@/components/admin/ItemForm";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Новый предмет" };

export const dynamic = "force-dynamic";

export default async function NewItemPage() {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const options = await getTaxonomyOptions();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Новый предмет</h1>
      <p className="text-sm text-stone-600">
        Сохраните предмет как черновик, затем добавьте фотографии и опубликуйте.
      </p>
      <ItemForm options={options} />
    </div>
  );
}
