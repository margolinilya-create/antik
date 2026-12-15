import type { Metadata } from "next";
import { getTaxonomyFull, SEO_TAXONOMY, LANDING_TAXONOMY } from "@/lib/queries/admin";
import { AddTermForm } from "@/components/admin/AddTermForm";
import { TaxonomyEditor } from "@/components/admin/TaxonomyEditor";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Справочники" };

export const dynamic = "force-dynamic";

const GROUPS = [
  { table: "categories", title: "Категории" },
  { table: "eras", title: "Эпохи" },
  { table: "makers", title: "Мастера / авторы" },
  { table: "materials", title: "Материалы" },
  { table: "techniques", title: "Техники" },
] as const;

export default async function TaxonomyPage() {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const data = await getTaxonomyFull();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Справочники</h1>
      <nav className="admin-group-links" aria-label="Группы справочников">
        {GROUPS.map((g) => <a key={g.table} href={`#${g.table}`}>{g.title}</a>)}
      </nav>
      <p className="text-sm text-stone-600">
        Изменения видны в каталоге и фильтрах. Удалять можно только записи без связанных предметов.
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        {GROUPS.map((g) => (
          <section
            id={g.table}
            key={g.table}
            className="admin-term-group rounded-lg border border-stone-200 bg-white p-5"
          >
            <h2 className="mb-3 text-sm font-semibold text-stone-700">{g.title}</h2>
            <TaxonomyEditor
              table={g.table}
              rows={data[g.table]}
              hasSeo={SEO_TAXONOMY.includes(g.table)}
              hasBody={LANDING_TAXONOMY.includes(g.table)}
            />
            <div className="mt-4 border-t border-stone-100 pt-4">
              <AddTermForm table={g.table} groupTitle={g.title} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
