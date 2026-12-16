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
  const [categories, covers] = await Promise.all([listVisibleCategories(), showcaseCovers()]);
  return <CollectionSections categories={categories} covers={covers} />;
}
