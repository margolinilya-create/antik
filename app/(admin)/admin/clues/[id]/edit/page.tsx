import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/admin/ids";
import { indexReasons } from "@/lib/admin/reference";
import { getClueForEdit, listSourceOptions } from "@/lib/queries/admin-reference";
import { addClueSource, removeClueSource } from "@/app/(admin)/admin/clues/actions";
import { ClueForm, ClueStatus } from "@/components/admin/reference/ClueForm";
import { SourceLinks } from "@/components/admin/reference/SourceLinks";
import { adminPageGuard } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактирование надписи" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-700">{title}</h2>
      {children}
    </section>
  );
}

export default async function EditCluePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPageGuard())) return null;
  const { id } = await params;
  const clue = isUuid(id) ? await getClueForEdit(id) : null;
  if (!clue) notFound();
  const sources = await listSourceOptions();
  const reasons = indexReasons({ textLength: (clue.explanation_ru ?? "").trim().length, sourceCount: clue.sources.length });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{clue.phrase}</h1>
        <Link href="/admin/clues" className="text-sm text-stone-600 hover:text-stone-900">
          ← Все надписи
        </Link>
      </div>
      <Section title="Публикация">
        <ClueStatus clue={clue} reasons={reasons} />
      </Section>
      <Section title="Надпись">
        <ClueForm clue={clue} />
      </Section>
      <Section title="Источники">
        <SourceLinks ownerId={clue.id} links={clue.sources} options={sources} add={addClueSource} remove={removeClueSource} />
      </Section>
    </div>
  );
}
