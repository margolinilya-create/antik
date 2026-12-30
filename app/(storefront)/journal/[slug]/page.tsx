import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ShareButtons } from "@/components/item/ShareButtons";
import { JOURNAL_AUTHOR, site } from "@/lib/site";
import { getJournalPost, getJournalSlugs } from "@/lib/queries/content";
import { listGlossaryTerms } from "@/lib/queries/glossary";
import { mentionedTerms } from "@/lib/knowledge/related";
import { articleMarks, articleTerms, furtherReading } from "@/lib/knowledge/connections";
import { articleContentKey } from "@/lib/knowledge/keys";
import { publishedMarkExamples } from "@/lib/queries/marks";
import { MarkCard } from "@/components/reference/MarkCard";
import { ReadingLinks } from "@/components/knowledge/ReadingLinks";
import { getBrandsForArticle, publishedReading } from "@/lib/queries/knowledge";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { RichText } from "@/components/content/RichText";
import { JsonLd } from "@/components/seo/JsonLd";
import { ARTICLE_BODY_ID, buildArticleJsonLd } from "@/lib/seo/jsonld";
import { stripBrand } from "@/lib/seo/title";
import { JournalCover } from "@/components/journal/JournalCover";
import { journalTheme, readingMinutes } from "@/lib/journal-art";
import { coverFor } from "@/lib/journal-covers";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getJournalSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getJournalPost(slug);
  if (!post) return { title: "Статья не найдена", robots: { index: false, follow: false } };
  const meta = pageMeta({
    path: `/journal/${slug}`,
    // Бренд в конце seo_title снимаем: его допишет шаблон layout, иначе «… | RELIQUA — RELIQUA».
    title: (post.seo_title && stripBrand(post.seo_title)) || post.title_ru,
    description: post.seo_description ?? post.excerpt_ru ?? undefined,
    ogType: "article",
    publishedTime: post.published_at,
    modifiedTime: post.updated_at ?? post.published_at,
    // Картинка OG — файл сегмента (opengraph-image.tsx).
    ogImage: "segment",
  });
  // В превью соцсетей — название статьи и её анонс, как раньше.
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      title: post.title_ru,
      ...(post.excerpt_ru ? { description: post.excerpt_ru } : {}),
    },
  };
}

export default async function JournalPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getJournalPost(slug);
  if (!post) notFound();
  const key = articleContentKey(post);
  const mark = articleMarks.get(key);
  const [brands, glossary, examples, more] = await Promise.all([
    getBrandsForArticle(slug, post.id), listGlossaryTerms(),
    publishedMarkExamples(mark ? [mark] : []), publishedReading(furtherReading(key)),
  ]);
  const curated = articleTerms.get(key) ?? [];
  const mentioned = mentionedTerms(glossary, [post.title_ru, post.excerpt_ru, post.body_ru].join(" "));
  const terms = [...new Set([...glossary.filter(t => curated.includes(t.slug)), ...mentioned])].slice(0, 5);

  const theme = journalTheme(post);
  const minutes = readingMinutes(post.body_ru);
  // Image credit shown only for the curated covers (not user-uploaded photos).
  const credit = post.cover_path ? null : coverFor(slug);

  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <JsonLd data={buildArticleJsonLd(post)} />
      <div className="space-y-5">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Журнал", url: "/journal" },
            { name: post.title_ru, url: `/journal/${slug}` },
          ]}
        />
        <KnowledgeNav active="journal" />
      </div>

      <header>
        <p className="eyebrow text-accent">{theme.label}</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          {post.title_ru}
        </h1>
        {post.excerpt_ru && (
          <p className="mt-5 text-lg leading-relaxed text-ink/80">
            {post.excerpt_ru}
          </p>
        )}

        {/* Byline: source, date, reading time */}
        <div className="mt-7 border-y border-line py-4 text-sm">
          <p className="font-medium text-ink">{JOURNAL_AUTHOR}</p>
          <p className="text-[0.72rem] uppercase tracking-[0.12em] text-faint">
            {post.published_at &&
              new Date(post.published_at).toLocaleDateString("ru-RU", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            {post.published_at ? " · " : ""}
            {minutes} мин чтения
          </p>
        </div>
      </header>

      {(credit || post.cover_path) && <figure className="space-y-2">
        <JournalCover
          post={post}
          priority
          sizes="(min-width: 768px) 768px, 100vw"
          className="aspect-[16/9] w-full"
        />
        {credit && (
          <figcaption className="text-xs leading-relaxed text-faint">
            Иллюстрация: {credit.author} ·{" "}
            {credit.licenseUrl ? (
              <a
                href={credit.licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline pb-0.5 hover:text-muted"
              >
                {credit.license}
              </a>
            ) : (
              credit.license
            )}{" "}
            ·{" "}
            <a
              href={credit.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline pb-0.5 hover:text-muted"
            >
              Wikimedia Commons
            </a>
          </figcaption>
        )}
      </figure>}

      <div id={ARTICLE_BODY_ID} className="max-w-[70ch] text-lg [&_h2]:text-2xl [&_h3]:text-xl [&>div]:text-[1.0625rem] sm:[&>div]:text-lg">
        <RichText text={post.body_ru} />
      </div>
      {examples.length > 0 && (
        <section className="space-y-4 border-t border-line pt-6">
          <h2 className="font-display text-2xl">Клеймо в справочнике</h2>
          <div className="max-w-64"><MarkCard mark={examples[0]} /></div>
        </section>
      )}
      {terms.length > 0 && (
        <section className="border-t border-line pt-6">
          <h2 className="font-display text-2xl">Термины по теме</h2>
          <div className="mt-2 flex flex-wrap gap-x-6">
            {terms.map(t => <Link className="inline-flex min-h-11 items-center text-accent underline underline-offset-4" key={t.slug} href={`/slovar/${t.slug}`}>{t.term_ru}</Link>)}
          </div>
        </section>
      )}

      {brands.length > 0 && (
        <section aria-labelledby="article-brands-title" className="border-t border-line pt-8">
          <h2 id="article-brands-title" className="font-display text-2xl font-medium">Бренды по теме статьи</h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
            {brands.map((brand) => (
              <li key={brand.slug}>
                <Link href={brand.href} className="inline-flex min-h-11 items-center text-sm text-ink link-underline">{brand.name_ru}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ReadingLinks posts={more} heading="Читать дальше" />

      <footer className="flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
        <Link href="/journal" className="text-xs uppercase tracking-[0.16em] text-accent link-underline pb-0.5">
          ← Все статьи
        </Link>
        <ShareButtons url={new URL(`/journal/${post.slug}`, site.url).href} title={post.title_ru} />
      </footer>
    </article>
  );
}
