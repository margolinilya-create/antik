import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemCard } from "@/components/catalog/ItemCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { selectionStock } from "@/lib/queries/selections";
import { buildItemListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { enoughItems, selections, selectionPath, selectItems, visibleSelections } from "@/lib/seo/selections";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

async function read({ params }: Props) {
  const { slug } = await params;
  const group = selections.find((s) => s.slug === slug);
  if (!group) notFound();
  const stock = await selectionStock();
  return { group, stock, items: selectItems(group, stock) };
}

export async function generateMetadata(props: Props) {
  const { group, items } = await read(props);
  const index = enoughItems(items.length);
  return pageMeta({
    path: index ? selectionPath(group) : null,
    title: group.title + (index ? " — купить в галерее" : ""),
    description: group.intro,
    robots: index ? undefined : { index: false, follow: true },
  });
}

export default async function SelectionPage(props: Props) {
  const { group, stock, items } = await read(props);
  const overlap = (s: typeof group) => s.members.filter((m) => group.members.includes(m)).length;
  const related = visibleSelections(stock).filter((s) => s !== group)
    .sort((a, b) => overlap(b) - overlap(a)).slice(0, 3);
  return (
    <div className="catalog-page space-y-8">
      <Breadcrumbs crumbs={[
        { name: "Главная", url: "/" },
        { name: "Разделы коллекции", url: "/sections" },
        { name: group.title, url: selectionPath(group) },
      ]} />
      <header className="max-w-3xl space-y-4">
        <h1 className="font-display text-3xl font-medium sm:text-4xl">{group.title}</h1>
        <p className="leading-relaxed text-muted">{group.intro}</p>
      </header>
      {items.length > 0 ? (
        <section>
          <JsonLd data={buildItemListJsonLd(items)} />
          <h2 className="eyebrow mb-5">В наличии</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
            {items.map((item, i) => <ItemCard key={item.id} item={item} eager={i < 4} />)}
          </div>
        </section>
      ) : <p>Сейчас в подборке нет доступных предметов.</p>}
      <div className="flex flex-wrap gap-6 border-t border-line pt-6">
        <Link className="gallery-text-link" href="/concierge">Заказать подбор</Link>
        <Link className="gallery-text-link" href="/catalog">Весь каталог</Link>
      </div>
      {related.length > 0 && <nav aria-label="Другие подборки" className="flex flex-wrap gap-5">
        {related.map((s) => <Link key={s.slug} className="gallery-text-link" href={selectionPath(s)}>{s.title}</Link>)}
      </nav>}
    </div>
  );
}
