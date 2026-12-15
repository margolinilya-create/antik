import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { getFactoryForEdit, listFactoryOptions, listSourceOptions } from "@/lib/queries/admin-reference";
import { addFactorySource, removeFactorySource } from "@/app/(admin)/admin/factories/actions";
import { FactoryForm, FactoryHistory, FactoryRelations } from "@/components/admin/reference/FactoryPanels";
import { SourceLinks } from "@/components/admin/reference/SourceLinks";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Карточка фабрики" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-700">{title}</h2>
      {children}
    </section>
  );
}

export default async function EditFactoryPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPageGuard())) return null;
  const { id } = await params;
  const factory = isUuid(id) ? await getFactoryForEdit(id) : null;
  if (!factory) notFound();
  const [factories, sources] = await Promise.all([listFactoryOptions(), listSourceOptions()]);
  const published = factory.reference_status === "published";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{factory.name_ru}</h1>
        <div className="flex items-center gap-4 text-sm">
          <Link href={`/admin/marks?maker=${factory.id}`} className="text-stone-600 hover:text-stone-900">
            Марки фабрики ({factory.mark_count}) →
          </Link>
          {published && (
            <Link href={`/marki/${factory.slug}`} target="_blank" prefetch={false} className="text-stone-600 hover:text-stone-900">
              Открыть на сайте ↗
            </Link>
          )}
          <Link href="/admin/factories" className="text-stone-600 hover:text-stone-900">
            ← Все фабрики
          </Link>
        </div>
      </div>
      {!published && (
        <p className="text-sm text-stone-600">
          Справочник фабрики не опубликован: страницы /marki/{factory.slug} и её марок на сайте нет.
        </p>
      )}
      <Section title="Справочные поля">
        <FactoryForm factory={factory} />
      </Section>
      <Section title="История">
        <FactoryHistory factory={factory} />
      </Section>
      <Section title="Владельцы и преемники">
        <FactoryRelations factory={factory} options={factories} />
      </Section>
      <Section title="Источники">
        <SourceLinks
          ownerId={factory.id}
          links={factory.sources}
          options={sources}
          add={addFactorySource}
          remove={removeFactorySource}
        />
      </Section>
    </div>
  );
}
