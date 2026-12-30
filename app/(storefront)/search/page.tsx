import { factoryName } from "@/lib/knowledge/search";
import { rankMatches } from "@/lib/knowledge/rank";
import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { searchItems } from "@/lib/queries/items";
import { searchJournalPosts } from "@/lib/queries/content";
import { ItemCard } from "@/components/catalog/ItemCard";
import { JournalCard } from "@/components/journal/JournalCard";
import { MarkCard } from "@/components/reference/MarkCard";
import { searchKnowledge } from "@/lib/queries/knowledge";
import { READING_LABELS, SIGNATURE_ROLES, SIGNATURES_PATH } from "@/lib/knowledge/signatures";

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
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "").trim().slice(0, 100);
  const knowledgeOnly = (Array.isArray(sp.scope) ? sp.scope[0] : sp.scope) === "knowledge";

  // Предметы и журнал ищутся независимо — одна пустая половина не должна
  // задерживать вторую.
  const canonicalName = factoryName(q)?.label;
  const [{ items, total }, journalMatches, result] = q
    ? await Promise.all([
        knowledgeOnly ? Promise.resolve({ items: [], total: 0 }) : searchItems({ q, sort: "relevance", limit: 48 }),
        // Rank matches before cutting the visible preview to six articles.
        searchJournalPosts(q, 32).then(matches => matches.length || !canonicalName || canonicalName === q
          ? matches : searchJournalPosts(canonicalName, 32)),
        searchKnowledge(q),
      ])
    : [{ items: [], total: 0 }, [], { brands: [], clues: [], terms: [], marks: [], markTotal: 0, signatures: [] }];

  const brands = rankMatches(q, result.brands, b => [b.name_ru, b.name_original, b.slug]);
  const terms = rankMatches(q, result.terms, t => [t.term_ru, t.term_original]);
  const marks = rankMatches(q, result.marks, m => [m.name_ru, m.inscription_text]);
  const journal = rankMatches(q, journalMatches, p => [p.title_ru]);
  const clues = rankMatches(q, result.clues, c => c.phrase.split("/"));
  const knowledge = { ...result, brands: brands.rows, marks: marks.rows, terms: terms.rows };
  const posts = journal.rows.slice(0, 6);
  const hasMorePosts = journalMatches.length > posts.length;
  const { signatures } = knowledge;
  const nothingFound = q && [items, posts, clues.rows, knowledge.brands, knowledge.terms, knowledge.marks, signatures]
    .every((rows) => rows.length === 0);

  const sections = [
    { exact: brands.exact, content: knowledge.brands.length > 0 && (
        <section key="brands" aria-labelledby="search-brands">
          <h2 id="search-brands" className="mb-5 font-display text-2xl">Бренды и мануфактуры</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {knowledge.brands.slice(0, 9).map((b) => (
              <Link key={b.slug} href={b.href} className="group min-w-0 border border-line bg-bg p-5 transition-colors hover:bg-surface">
                <h3 className="font-display text-xl leading-snug text-ink group-hover:text-accent [overflow-wrap:anywhere]">{b.name_ru}</h3>
                <p className="mt-2 text-sm text-muted">{[b.country, b.city, b.founded].filter(Boolean).join(" · ")}</p>
                {b.tagline_ru && <p className="mt-3 text-sm leading-relaxed text-muted">{b.tagline_ru}</p>}
                <span className="mt-4 inline-block text-sm text-accent">История{b.has_reference ? " и клейма" : " бренда"} →</span>
              </Link>
            ))}
          </div>
          {knowledge.brands.length > 9 && <Link href={`/brands?q=${encodeURIComponent(q)}`} className="gallery-text-link mt-5">Все найденные бренды</Link>}
        </section>
      ) },
    { exact: false, content: signatures.length > 0 && (
        <section key="signatures" aria-labelledby="search-signatures">
          <h2 id="search-signatures" className="mb-5 font-display text-2xl">Подписи художников</h2>
          <ul className="divide-y divide-line border-y border-line">
            {signatures.slice(0, 6).map((entry) => (
              <li key={entry.id}>
                <Link href={`${SIGNATURES_PATH}?${new URLSearchParams({ q, entry: entry.id })}#signature-${entry.id}`}
                  className="block py-4 hover:text-accent [overflow-wrap:anywhere]">
                  <span className="text-sm text-accent">{READING_LABELS[entry.basis]}</span>
                  <span className="block font-display text-2xl">{entry.reading}</span>
                  <span className="text-sm text-muted">{SIGNATURE_ROLES[entry.role]} · {entry.object}</span>
                </Link>
              </li>
            ))}
          </ul>
          {signatures.length > 6 && (
            <Link href={`${SIGNATURES_PATH}?q=${encodeURIComponent(q)}`} className="gallery-text-link mt-5">Все найденные подписи</Link>
          )}
        </section>
      ) },
    { exact: marks.exact, content: knowledge.marks.length > 0 && (
        <section key="marks" aria-labelledby="search-marks">
          <h2 id="search-marks" className="mb-5 font-display text-2xl">Клейма на предметах</h2>
          {"markExplanation" in result && result.markExplanation && (
            <p className="mb-4 text-sm text-muted">Клейма по запросу «{result.markExplanation}»</p>
          )}
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
            {knowledge.marks.slice(0, 8).map((mark) => <MarkCard key={`${mark.maker_slug}/${mark.slug}`} mark={mark} />)}
          </div>
          {knowledge.markTotal > 8 && <Link href={`/marki?q=${encodeURIComponent(q)}#results`} className="gallery-text-link mt-5">Все найденные клейма ({knowledge.markTotal})</Link>}
        </section>
      ) },
    { exact: terms.exact, content: knowledge.terms.length > 0 && (
        <section key="terms" aria-labelledby="search-terms">
          <h2 id="search-terms" className="mb-5 font-display text-2xl">Словарь</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {knowledge.terms.slice(0, 8).map((term) => (
              <li key={term.slug} className="min-w-0 border border-line bg-bg p-5">
                <Link href={`/slovar/${term.slug}`} className="font-display text-xl leading-snug hover:text-accent">{term.term_ru}</Link>
                {term.short_def_ru && <p className="mt-2 text-sm leading-relaxed text-muted">{term.short_def_ru}</p>}
              </li>
            ))}
          </ul>
          {knowledge.terms.length > 8 && <Link href={`/slovar?q=${encodeURIComponent(q)}`} className="gallery-text-link mt-5">Все найденные термины</Link>}
        </section>
      ) },
    { exact: false, content: items.length > 0 && (
        <section key="items">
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
      ) },
    { exact: journal.exact, content: posts.length > 0 && (
        <section key="journal">
          <div className="mb-8 flex items-center gap-6">
            <h2 className="eyebrow">Журнал</h2>
            <div className="gold-rule flex-1" />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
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
      ) },
    { exact: clues.exact, content: clues.rows.length > 0 && (
        <section key="clues">
          <h2 className="mb-4 font-display text-2xl">Датирующие надписи</h2>
          {clues.rows.map(c => <Link key={c.slug} className="block border-t border-line py-4 hover:underline" href={`/marki/priznaki/${c.slug}`}>{c.phrase} →</Link>)}
        </section>
      ) },
  ];

  return (
    <div className="catalog-page space-y-8">
      <header>
        <h1 className="[overflow-wrap:anywhere] font-display text-3xl font-medium tracking-tight">
          {q ? `Результаты поиска: «${q}»` : knowledgeOnly ? "Поиск для коллекционера" : "Поиск по сайту"}
        </h1>
        {q && (
          <p className="eyebrow mt-2">
            {!knowledgeOnly && <>Предметов: {total} · </>}Брендов: {knowledge.brands.length} · Клейм: {knowledge.markTotal}{clues.rows.length > 0 && <> · Надписей: {clues.rows.length}</>} · Терминов: {knowledge.terms.length} · Статей: {hasMorePosts ? "больше 6" : posts.length}
            {signatures.length > 0 && <> · Подписей: {signatures.length}</>}
          </p>
        )}
      </header>

      <form action="/search" method="get" role="search" aria-label="Поиск по сайту" className="flex items-stretch border border-line bg-surface">
        {knowledgeOnly && <input type="hidden" name="scope" value="knowledge" />}
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          autoComplete="off"
          aria-label="Поисковый запрос"
          maxLength={100}
          placeholder={knowledgeOnly ? "Например: Мейсен, кобальт, клеймо…" : "Предмет, бренд, клеймо, термин…"}
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-4"
        />
        <button type="submit" className="flex min-h-12 items-center justify-center gap-2 border-l border-line px-3 text-sm text-ink hover:bg-elevated sm:px-5">
          <Search size={18} aria-hidden />
          Найти
        </button>
      </form>

      <nav aria-label="Область поиска" className="flex flex-wrap gap-2 text-sm">
        <Link href={`/search${q ? `?q=${encodeURIComponent(q)}` : ""}`} aria-current={!knowledgeOnly ? "page" : undefined} className={`inline-flex min-h-11 items-center border px-4 transition-colors ${!knowledgeOnly ? "border-ink bg-ink text-bg" : "border-line hover:border-accent hover:text-accent"}`}>Весь сайт</Link>
        <Link href={`/search?scope=knowledge${q ? `&q=${encodeURIComponent(q)}` : ""}`} aria-current={knowledgeOnly ? "page" : undefined} className={`inline-flex min-h-11 items-center border px-4 transition-colors ${knowledgeOnly ? "border-ink bg-ink text-bg" : "border-line hover:border-accent hover:text-accent"}`}>Коллекционеру</Link>
        <Link href="/collectors" className="inline-flex min-h-11 items-center px-3 text-accent hover:underline">Все разделы знаний →</Link>
      </nav>

      {!q && (
        <p className="border border-dashed border-line bg-surface px-4 py-16 text-center text-sm text-muted">
          {knowledgeOnly ? "Введите название бренда, клеймо или термин — найдём материалы в справочниках и журнале." : "Введите запрос — найдём предметы, бренды, клейма, термины и статьи."}
        </p>
      )}

      {nothingFound && (
        <div className="border border-dashed border-line bg-surface px-4 py-12 text-center text-sm text-muted">
          <p>Ничего не найдено. Попробуйте другое написание или более короткий запрос.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/catalog" className="gallery-text-link">Весь каталог</Link>
            <Link href="/collectors" className="gallery-text-link">Коллекционеру</Link>
            <Link href="/concierge" className="gallery-text-link">Подбор под запрос</Link>
          </div>
        </div>
      )}

      {sections.sort((a, b) => Number(b.exact) - Number(a.exact)).map(section => section.content)}
    </div>
  );
}

