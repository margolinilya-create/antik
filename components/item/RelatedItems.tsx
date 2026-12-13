import { ItemCard } from "@/components/catalog/ItemCard";
import type { ItemListRow } from "@/types/database";

export function RelatedItems({ items }: { items: ItemListRow[] }) {
  if (items.length === 0) return null;
  return (
    <section className="catalog-section">
      <div className="mb-8 flex items-center gap-6">
        <h2 className="font-display text-xl font-medium tracking-tight">Похожие предметы</h2>
        <div className="gold-rule flex-1" />
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
