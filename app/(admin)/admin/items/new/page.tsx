import type { Metadata } from "next";
import { getTaxonomyOptions } from "@/lib/queries/admin";
import { ItemForm } from "@/components/admin/ItemForm";
import { adminPageGuard } from "@/lib/supabase/auth";

import { ItemEditorTitle } from "@/components/admin/ItemEditorTitle";
import "@/components/admin/item-editor.css";

export const metadata: Metadata = { title: "Новый предмет" };

export const dynamic = "force-dynamic";

export default async function NewItemPage() {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const options = await getTaxonomyOptions();

  return (
    <div className="item-editor">
      <ItemEditorTitle />
      <ItemForm options={options} />
    </div>
  );
}
