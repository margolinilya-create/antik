import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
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
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "").trim();

  // Предметы и журнал ищутся независимо — одна пустая половина не должна
  // задерживать вторую.
  const [{ items, total }, journalMatches] = q
    ? await Promise.all([
        searchItems({ q, sort: "relevance", limit: 48 }),
        // A seventh result proves there are more without inventing a total count.
        searchJournalPosts(q, 7),
      ])
    : [{ items: [], total: 0 }, []];

  const posts = journalMatches.slice(0, 6);
  const hasMorePosts = journalMatches.length > posts.length;
  const nothingFound = q && items.length === 0 && posts.length === 0;

  return (
    <div className="catalog-page space-y-8">
      <header>
        <h1 className="[overflow-wrap:anywhere] font-display text-3xl font-medium tracking-tight">
          {q ? `Результаты поиска: «${q}»` : "Поиск по сайту"}
        </h1>
        {q && (
          <p className="eyebrow mt-2">
            Предметов: {total} · Статей: {hasMorePosts ? "больше 6" : posts.length}
          </p>
        )}
      </header>

      <form action="/search" method="get" role="search" aria-label="Поиск по сайту" className="flex items-stretch border border-line bg-surface">
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          autoComplete="off"
          aria-label="Поисковый запрос"
          placeholder="Предмет, мануфактура, эпоха…"
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-4"
        />
        <button type="submit" className="flex min-h-12 items-center justify-center gap-2 border-l border-line px-3 text-sm text-ink hover:bg-elevated sm:px-5">
          <Search size={18} aria-hidden />
          Найти
        </button>
      </form>

      {!q && (
        <p className="border border-dashed border-line bg-surface px-4 py-16 text-center text-sm text-muted">
          Введите запрос — поищем по предметам коллекции и статьям журнала.
        </p>
      )}

      {nothingFound && (
        <div className="border border-dashed border-line bg-surface px-4 py-12 text-center text-sm text-muted">
          <p>Ничего не найдено. Уточните запрос выше или посмотрите предметы в каталоге.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/catalog" className="gallery-text-link">Весь каталог</Link>
            <Link href="/concierge" className="gallery-text-link">Подбор под запрос</Link>
          </div>
        </div>
      )}

      {items.length > 0 && (
        <section>
          <div className="mb-8 flex items-center gap-6">
            <h2 className="eyebrow">Предметы</h2>
            <div className="gold-rule flex-1" />
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
          {total > 48 && (
            <Link href={`/catalog?q=${encodeURIComponent(q)}&sort=relevance`} className="gallery-text-link mt-6">
              Все найденные предметы
            </Link>
          )}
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
          {hasMorePosts && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              <p>Показаны первые 6 статей по вашему запросу.</p>
              <Link href="/journal" className="gallery-text-link">Перейти в журнал</Link>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

