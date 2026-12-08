import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getItemForEdit, getTaxonomyOptions } from "@/lib/queries/admin";
import { ItemForm } from "@/components/admin/ItemForm";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { ItemMarks } from "@/components/admin/ItemMarks";
import { listMarkOptions } from "@/lib/queries/admin-reference";
import { DeleteItemButton } from "@/components/admin/DeleteItemButton";
import { itemHasPublicPage } from "@/lib/admin/public-page";
import { adminPageGuard } from "@/lib/supabase/auth";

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{item.title_ru}</h1>
        {itemHasPublicPage(item.status) && (
          <Link
            href={`/item/${item.slug}`}
            target="_blank" prefetch={false}
            className="text-sm text-stone-600 hover:text-stone-900"
          >
            Открыть на сайте ↗
          </Link>
        )}
      </div>

      <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-700">Фотографии</h2>
        <ImageUploader itemId={item.id} images={item.images} />
      </section>

      <ItemForm item={item} options={options} />

      <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-700">Марки и клейма</h2>
        <p className="text-sm text-stone-500">
          Марка из справочника: в карточке предмета появится блок «Клеймо», а предмет — на странице марки. Фото клейма
          отметьте флажком «фото клейма» у самого фото.
        </p>
        <ItemMarks itemId={item.id} markIds={item.mark_ids} options={markOptions} />
      </section>

      <section className="rounded-lg border border-red-200 bg-red-50 p-5">
        <h2 className="text-sm font-semibold text-red-700">Опасная зона</h2>
        {!item.published_at && item.status === "draft" ? (
          <>
            <p className="mb-3 mt-1 text-sm text-red-700">
              Удаление необратимо. Доступно только для черновиков, которых не было на витрине.
            </p>
            <DeleteItemButton id={item.id} />
          </>
        ) : (
          <p className="mt-1 text-sm text-red-700">
            Предмет уже был на витрине, у него есть адрес в поиске — удалить его нельзя. Чтобы
            снять с витрины, выберите статус «Архив»: старый адрес будет вести в его раздел.
            Проданные предметы оставляйте в статусе «Продано» — они работают на SEO.
          </p>
        )}
      </section>
    </div>
  );
}
