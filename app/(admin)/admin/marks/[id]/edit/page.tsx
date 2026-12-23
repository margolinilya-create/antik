import Link from "next/link";
import { notFound } from "next/navigation";
import { adminPageGuard } from "@/lib/supabase/auth";
import { isUuid } from "@/lib/admin/ids";
import { indexReasons } from "@/lib/admin/reference";
import {
  getMarkForEdit,
  listClueOptions,
  listFactoryOptions,
  listSourceOptions,
} from "@/lib/queries/admin-reference";
import { addMarkSource, removeMarkSource } from "@/app/(admin)/admin/marks/actions";
import { MarkForm } from "@/components/admin/reference/MarkForm";
import { MarkClues, MarkDiagramUpload, MarkImages, MarkNotes, MarkPublish } from "@/components/admin/reference/MarkPanels";
import { SourceLinks } from "@/components/admin/reference/SourceLinks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактирование марки" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-700">{title}</h2>
      {children}
    </section>
  );
}

export default async function EditMarkPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPageGuard())) return null;
  const { id } = await params;
  const mark = isUuid(id) ? await getMarkForEdit(id) : null;
  if (!mark) notFound();
  const [factories, sources, clues] = await Promise.all([listFactoryOptions(), listSourceOptions(), listClueOptions()]);
  const reasons = indexReasons({ textLength: (mark.description_ru ?? "").trim().length, sourceCount: mark.sources.length });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          {mark.name_ru}
          {mark.maker && <span className="ml-2 text-base font-normal text-stone-600">· {mark.maker.name_ru}</span>}
        </h1>
        <Link href="/admin/marks" className="text-sm text-stone-600 hover:text-stone-900">
          ← Все марки
        </Link>
      </div>
      <Section title="Публикация">
        <MarkPublish mark={mark} indexable={reasons.length === 0} reasons={reasons} />
      </Section>
      <Section title="Марка">
        <MarkForm mark={mark} factories={factories} />
      </Section>
      <Section title="Источники">
        <SourceLinks ownerId={mark.id} links={mark.sources} options={sources} add={addMarkSource} remove={removeMarkSource} />
      </Section>
      <Section title="Фото и схемы">
        <MarkImages mark={mark} />
      </Section>
      <Section title="Добавить схему RELIQUA">
        <MarkDiagramUpload markId={mark.id} sources={mark.sources} />
      </Section>
      <Section title="Датирующие надписи">
        <MarkClues mark={mark} options={clues} />
      </Section>
      <Section title="Заметки владельца">
        <MarkNotes mark={mark} />
      </Section>
    </div>
  );
}
