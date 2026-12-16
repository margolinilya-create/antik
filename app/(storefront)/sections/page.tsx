import { CollectionSections, collectionSections } from "@/components/catalog/CollectionSections";
import { searchItems } from "@/lib/queries/items";
import { listVisibleCategories } from "@/lib/queries/taxonomy";
import { pageMeta } from "@/lib/seo/meta";

export const revalidate = 3600;

export const metadata = pageMeta({
  path: "/sections",
  title: "Разделы коллекции",
  description: "Разделы антикварной галереи RELIQUA. Откройте подборку по виду искусства или найдите предмет по названию, мастеру и эпохе.",
});

export default async function SectionsPage() {
  const [categories, result] = await Promise.all([
    listVisibleCategories(),
    searchItems({ limit: 8, sort: "newest" }),
  ]);
  const sections = await collectionSections(categories, result);
  return <CollectionSections sections={sections} total={result.total} />;
}
