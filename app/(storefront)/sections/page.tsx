import Link from "next/link";
import { selectionStock } from "@/lib/queries/selections";
import { visibleSelections, selectionPath } from "@/lib/seo/selections";
import { CollectionSections } from "@/components/catalog/CollectionSections";
import { showcaseCovers } from "@/lib/queries/showcase";
import { listVisibleCategories } from "@/lib/queries/taxonomy";
import { pageMeta } from "@/lib/seo/meta";

export const revalidate = 3600;

export const metadata = pageMeta({
  path: "/sections",
  title: "Разделы коллекции",
  description: "Разделы антикварной галереи RELIQUA. Откройте подборку по виду искусства или найдите предмет по названию, мастеру и эпохе.",
});

export default async function SectionsPage() {
  const [categories, covers, stock] = await Promise.all([listVisibleCategories(), showcaseCovers(), selectionStock()]);
  const groups = visibleSelections(stock);
  return <>
    <CollectionSections categories={categories} covers={covers} />
    {groups.length > 0 && <section className="catalog-page space-y-5 py-10" aria-labelledby="selections">
      <h2 id="selections" className="font-display text-3xl">Подборки из наличия</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map((s) => <Link key={s.slug} className="gallery-text-link" href={selectionPath(s)}>{s.title}</Link>)}
      </div>
    </section>}
  </>;
}
