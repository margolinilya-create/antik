import type { Metadata } from "next";
import { searchItems } from "@/lib/queries/items";
import { searchJournalPosts } from "@/lib/queries/content";
import { ItemCard } from "@/components/catalog/ItemCard";
import { JournalCard } from "@/components/journal/JournalCard";

export const metadata: Metadata = {
  title: "Поиск по сайту",
  robots: { index: false, follow: true },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "";

  // Предметы и журнал ищутся независимо — одна пустая половина не должна
  // задерживать вторую.
  const [{ items, total }, posts] = q
    ? await Promise.all([
        searchItems({ q, sort: "relevance", limit: 48 }),
        searchJournalPosts(q, 6),
      ])
    : [{ items: [], total: 0 }, []];

  const nothingFound = q && items.length === 0 && posts.length === 0;

  return (
    <div className="catalog-page space-y-14">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight">
          {q ? `Результаты поиска: «${q}»` : "Поиск по сайту"}
        </h1>
        {q && (
          <p className="eyebrow mt-2">
            Предметов: {total} · Статей: {posts.length}
          </p>
        )}
      </header>

      {!q && (
        <p className="border border-dashed border-line bg-surface px-4 py-16 text-center text-sm text-muted">
          Введите запрос — поищем по предметам коллекции и статьям журнала.
        </p>
      )}

      {nothingFound && (
        <p className="border border-dashed border-line bg-surface px-4 py-16 text-center text-sm text-muted">
          Ничего не найдено. Попробуйте другой запрос.
        </p>
      )}

      {items.length > 0 && (
        <section>
          <div className="mb-8 flex items-center gap-6">
            <h2 className="eyebrow">Предметы</h2>
            <div className="gold-rule flex-1" />
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section>
          <div className="mb-8 flex items-center gap-6">
            <h2 className="eyebrow">Журнал</h2>
            <div className="gold-rule flex-1" />
          </div>
          <div className="grid gap-px border border-line bg-line md:grid-cols-3">
            {posts.map((post) => (
              <JournalCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
