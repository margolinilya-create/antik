import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGlossarySlugs, getGlossaryTerm, listGlossaryTerms } from "@/lib/queries/glossary";
import { articlesForTerm } from "@/lib/queries/knowledge";
import { ReadingLinks } from "@/components/knowledge/ReadingLinks";
import { MarkCard } from "@/components/reference/MarkCard";
import { searchMarks } from "@/lib/queries/marks";
import { relatedTerms } from "@/lib/knowledge/glossary";
import { SourcesList } from "@/components/reference/SourcesList";
import { RichText } from "@/components/content/RichText";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildDefinedTermJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { GLOSSARY_PATH, isTermIndexable, termDescription, termTitle } from "@/lib/reference/glossary";

export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ term: string }>;

export async function generateStaticParams() {
  return (await getGlossarySlugs()).map((term) => ({ term }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getGlossaryTerm((await params).term);
  if (!t) return { title: "Термин не найден", robots: { index: false, follow: false } };
  // Тонкий термин: noindex, follow без canonical и og:url — как тонкая марка (§8).
  const indexable = isTermIndexable(t);
  return pageMeta({
    path: indexable ? `${GLOSSARY_PATH}/${t.slug}` : null,
    title: termTitle(t),
    description: termDescription(t),
    ogType: "article",
    modifiedTime: t.updated_at,
    robots: indexable ? undefined : { index: false, follow: true },
  });
}

export default async function GlossaryTermPage({ params }: { params: Params }) {
  const t = await getGlossaryTerm((await params).term);
  if (!t) notFound();
  const [terms, posts, { marks }] = await Promise.all([
    listGlossaryTerms(), articlesForTerm(t.slug),
    t.slug === "kobalt" ? searchMarks({ page: 1, color: "cobalt" }) : { marks: [] },
  ]);
  const related = relatedTerms(terms, t.slug, [t.short_def_ru, t.body_ru].join(" "));
  const examples = marks.filter(m => m.image_path).slice(0, 4);
  const body = t.body_ru?.trim();
  const definition = t.short_def_ru?.trim();

  return (
    <article className="space-y-7 sm:space-y-10">
      <JsonLd data={buildDefinedTermJsonLd(t)} />
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Словарь", url: GLOSSARY_PATH },
            { name: t.term_ru, url: `${GLOSSARY_PATH}/${t.slug}` },
          ]}
        />
        <KnowledgeNav active="glossary" />
      </div>
      <header className="max-w-3xl">
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          {t.term_ru}
        </h1>
        {t.term_original && <p className="mt-3 text-sm text-faint">{t.term_original}</p>}
        {definition && !body?.startsWith(definition) && <p className="mt-5 border-l-2 border-accent pl-5 text-lg leading-relaxed text-ink">{definition}</p>}
      </header>

      {t.body_ru?.trim() && (
        <section className="max-w-3xl">
          <RichText text={t.body_ru} />
        </section>
      )}

      {(t.material || t.technique) && (
        <p className="flex max-w-3xl flex-wrap items-center gap-3 text-sm text-muted">
          {t.material && (
            <Link href={`/catalog?material=${t.material.slug}`} className="gallery-text-link">
              {t.material.name_ru} в каталоге →
            </Link>
          )}
          {t.technique && <>Техника в описаниях предметов: {t.technique.name_ru}.</>}
        </p>
      )}

      {examples.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-2xl">Кобальтовые клейма</h2>
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {examples.map(mark => <MarkCard key={mark.maker_slug + "/" + mark.slug} mark={mark} />)}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="max-w-3xl border-t border-line pt-6">
          <h2 className="font-display text-2xl">Связанные термины</h2>
          <ul className="mt-2 flex flex-wrap gap-x-6">
            {related.map(term => (
              <li key={term.slug}>
                <Link className="gallery-text-link inline-flex min-h-11 items-center" href={`/slovar/${term.slug}`}>{term.term_ru}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ReadingLinks posts={posts} />
      <SourcesList sources={t.sources} />

      <p>
        <Link href={GLOSSARY_PATH} className="text-sm text-muted link-underline">
          ← Все термины словаря
        </Link>
      </p>
    </article>
  );
}
