import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getItemForEdit, getTaxonomyOptions } from "@/lib/queries/admin";
import { ItemForm } from "@/components/admin/ItemForm";
import { listMarkOptions } from "@/lib/queries/admin-reference";
import { adminPageGuard } from "@/lib/supabase/auth";

import { ItemEditorTitle } from "@/components/admin/ItemEditorTitle";
import "@/components/admin/item-editor.css";

export const metadata: Metadata = { title: "Редактирование предмета" };

export const dynamic = "force-dynamic";

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const { id } = await params;
  const [item, options, markOptions] = await Promise.all([
    getItemForEdit(id),
    getTaxonomyOptions(),
    listMarkOptions(),
  ]);
  if (!item) notFound();

  return (
    <div className="item-editor">
      <ItemEditorTitle item={item} />
      <ItemForm key={item.id} item={item} markOptions={markOptions} options={options} />
    </div>
  );
}
