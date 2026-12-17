import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { COLLECTORS_PATH, KNOWLEDGE_SECTIONS } from "@/lib/knowledge/navigation";
import { publishedSignatures } from "@/lib/knowledge/signature-index";
import { SIGNATURES_PATH } from "@/lib/knowledge/signatures";
import { brandTopicSlugs } from "@/lib/knowledge/topics";
import { listKnowledgeBrands } from "@/lib/queries/knowledge";
import { listReferenceFactories } from "@/lib/queries/marks";
import { listGlossaryTerms } from "@/lib/queries/glossary";
import { listJournalPosts } from "@/lib/queries/content";
import { pageMeta } from "@/lib/seo/meta";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  path: COLLECTORS_PATH,
  title: "Коллекционеру — бренды, клейма, словарь и журнал",
  description:
    "Истории мануфактур, определитель клейм, словарь материалов и техник, статьи об антиквариате. Найдите нужный раздел или начните с общего поиска.",
});

export default async function CollectorsPage() {
  const [brands, factories, terms, posts] = await Promise.all([
    listKnowledgeBrands(),
    listReferenceFactories(),
    listGlossaryTerms(),
    listJournalPosts(6),
  ]);
  const spotlight = brands.find((brand) => brand.editorial_key === "meissen");
  const markCount = factories.reduce((total, factory) => total + factory.mark_count, 0);
  const counts: Partial<Record<(typeof KNOWLEDGE_SECTIONS)[number]["id"], string>> = {
    ...(brands.length > 0 ? { brands: `Брендов и мануфактур: ${brands.length}` } : {}),
    ...(markCount > 0 ? { marks: `Клейм: ${markCount}` } : {}),
    ...(terms.length > 0 ? { glossary: `Терминов: ${terms.length}` } : {}),
  };
  const selectedTerms = brandTopicSlugs(spotlight?.editorial_key).terms
    .map((slug) => terms.find((term) => term.slug === slug))
    .filter((term) => term !== undefined)
    .slice(0, 4);
  const termsToShow = selectedTerms.length > 0 ? selectedTerms : terms.slice(0, 4);

  return (
    <div className="space-y-12 sm:space-y-16">
      <Breadcrumbs crumbs={[{ name: "Главная", url: "/" }, { name: "Коллекционеру", url: COLLECTORS_PATH }]} />

      <header className="max-w-3xl">
        <p className="eyebrow text-accent">Знания об антиквариате</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl">
          Коллекционеру
        </h1>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted">
          Узнать историю мануфактуры, прочитать клеймо, разобраться в термине или найти статью.
          {publishedSignatures.length > 0 ? "Сравнить подписи художников." : "Четыре раздела помогают рассмотреть предмет с разных сторон."}
        </p>
      </header>

      <form action="/search" method="get" role="search" aria-label="Поиск для коллекционера" className="flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-end">
        <input type="hidden" name="scope" value="knowledge" />
        <label className="min-w-0 flex-1 text-sm text-muted">
          {publishedSignatures.length > 0 ? "Художник, бренд, клеймо, термин или статья" : "Бренд, клеймо, термин или статья"}
          <input
            type="search"
            name="q"
            maxLength={100}
            required
            placeholder="Например: Мейсен, мечи, кобальт"
            className="mt-2 min-h-11 w-full border border-line bg-surface px-3 py-2.5 text-base text-ink focus:border-accent"
          />
        </label>
        <button type="submit" className="min-h-11 bg-ink px-7 py-3 text-sm text-bg transition-colors hover:bg-accent">
          Найти
        </button>
      </form>

      {publishedSignatures.length > 0 && (
        <Link href={SIGNATURES_PATH} className="block border-y border-line py-6 hover:text-accent">
          <h2 className="font-display text-3xl font-medium">Подписи художников <span aria-hidden="true">→</span></h2>
          <p className="mt-2 text-sm text-muted">Поиск по фамилии, инициалам или части надписи на предмете.</p>
        </Link>
      )}

      <nav aria-label="Разделы для коллекционера">
        <ul className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
          {KNOWLEDGE_SECTIONS.map((section) => (
            <li key={section.id} className="min-w-0 bg-bg">
              <Link href={section.href} className="relative flex h-full flex-col p-4 transition-colors hover:bg-surface focus-visible:z-10 sm:p-6">
                <h2 className="font-display text-2xl font-medium text-ink sm:text-3xl">{section.label}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">{section.description}</p>
                <span className="mt-auto pt-6 text-xs text-faint">{counts[section.id] ?? "Открыть раздел"} <span aria-hidden="true">↗</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {spotlight && (
        <section aria-labelledby="spotlight-title" className="grid gap-8 border-y border-line py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-center">
          {spotlight.identity && (
            <figure className="min-w-0 max-w-xs space-y-3">
              <Image
                src={spotlight.identity.src}
                alt={spotlight.identity.alt}
                width={spotlight.identity.width}
                height={spotlight.identity.height}
                sizes="(min-width: 768px) 320px, 85vw"
                className="h-16 w-full object-contain object-left"
              />
              <figcaption className="text-xs leading-relaxed text-faint">
                {spotlight.identity.caption}.{" "}
                <a href={spotlight.identity.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-ink">
                  {spotlight.identity.sourceTitle}
                </a>
              </figcaption>
            </figure>
          )}
          <div className="min-w-0">
            <p className="eyebrow text-accent">Мануфактура в фокусе</p>
            <h2 id="spotlight-title" className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">{spotlight.name_ru}</h2>
            {[spotlight.country, spotlight.city, spotlight.founded].some(Boolean) && (
              <p className="mt-3 text-sm text-muted">{[spotlight.country, spotlight.city, spotlight.founded].filter(Boolean).join(" · ")}</p>
            )}
            {spotlight.tagline_ru && <p className="mt-4 max-w-xl leading-relaxed text-muted">{spotlight.tagline_ru}</p>}
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <Link href={spotlight.href} className="inline-flex min-h-6 items-center link-underline text-ink">История мануфактуры <span aria-hidden="true" className="ml-1">→</span></Link>
              {spotlight.has_reference && (
                <Link href={`/marki/${spotlight.slug}`} className="inline-flex min-h-6 items-center link-underline text-muted">Клейма мануфактуры <span aria-hidden="true" className="ml-1">→</span></Link>
              )}
            </div>
          </div>
        </section>
      )}

      {(termsToShow.length > 0 || posts.length > 0) && (
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          {termsToShow.length > 0 && (
            <section aria-labelledby="terms-title">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-4">
                <h2 id="terms-title" className="font-display text-2xl font-medium">Термины коллекционера</h2>
                <Link href="/slovar" className="text-sm text-muted link-underline">Весь словарь</Link>
              </div>
              <ul className="divide-y divide-line">
                {termsToShow.map((term) => (
                  <li key={term.slug} className="py-5">
                    <Link href={`/slovar/${term.slug}`} className="font-display text-xl text-ink hover:text-accent">{term.term_ru}</Link>
                    {term.short_def_ru && <p className="mt-2 text-sm leading-relaxed text-muted">{term.short_def_ru}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {posts.length > 0 && (
            <section aria-labelledby="journal-title">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-4">
                <h2 id="journal-title" className="font-display text-2xl font-medium">Из журнала</h2>
                <Link href="/journal" className="text-sm text-muted link-underline">Все статьи</Link>
              </div>
              <ul className="divide-y divide-line">
                {posts.slice(0, 3).map((post) => (
                  <li key={post.slug} className="py-5">
                    <Link href={`/journal/${post.slug}`} className="font-display text-xl leading-snug text-ink hover:text-accent">{post.title_ru}</Link>
                    {post.excerpt_ru && <p className="mt-2 text-sm leading-relaxed text-muted">{post.excerpt_ru}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
