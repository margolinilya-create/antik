import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { indexReasons } from "@/lib/admin/reference";
import { getGlossaryTermForEdit, listMaterialAndTechniqueOptions, listSourceOptions } from "@/lib/queries/admin-reference";
import { addGlossarySource, removeGlossarySource } from "@/app/(admin)/admin/glossary/actions";
import { GlossaryForm, GlossaryStatus } from "@/components/admin/reference/GlossaryForm";
import { SourceLinks } from "@/components/admin/reference/SourceLinks";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Термин словаря" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-700">{title}</h2>
      {children}
    </section>
  );
}

export default async function EditGlossaryTermPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPageGuard())) return null;
  const { id } = await params;
  const term = isUuid(id) ? await getGlossaryTermForEdit(id) : null;
  if (!term) notFound();
  const [sources, { materials, techniques }] = await Promise.all([listSourceOptions(), listMaterialAndTechniqueOptions()]);
  const reasons = indexReasons({ textLength: (term.body_ru ?? "").trim().length, sourceCount: term.sources.length });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{term.term_ru}</h1>
        <Link href="/admin/glossary" className="text-sm text-stone-600 hover:text-stone-900">
          ← Весь словарь
        </Link>
      </div>
      <Section title="Публикация">
        <GlossaryStatus term={term} reasons={reasons} />
      </Section>
      <Section title="Термин">
        <GlossaryForm term={term} materials={materials} techniques={techniques} />
      </Section>
      <Section title="Источники">
        <SourceLinks ownerId={term.id} links={term.sources} options={sources} add={addGlossarySource} remove={removeGlossarySource} />
      </Section>
    </div>
  );
}
