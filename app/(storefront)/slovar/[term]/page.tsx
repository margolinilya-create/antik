import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGlossarySlugs, getGlossaryTerm } from "@/lib/queries/glossary";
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

  return (
    <article className="space-y-12">
      <JsonLd data={buildDefinedTermJsonLd(t)} />
      <div className="space-y-5">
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
        <p className="eyebrow text-accent">Словарь фарфора</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          {t.term_ru}
        </h1>
        {t.term_original && <p className="mt-3 text-sm text-faint">{t.term_original}</p>}
        {t.short_def_ru && <p className="mt-6 text-[1.05rem] leading-relaxed text-ink">{t.short_def_ru}</p>}
      </header>

      {t.body_ru?.trim() && (
        <section className="max-w-3xl">
          <RichText text={t.body_ru} />
        </section>
      )}

      {(t.material || t.technique) && (
        <p className="max-w-3xl text-sm text-muted">
          {t.material && (
            <>
              Предметы галереи из этого материала:{" "}
              <Link href={`/catalog?material=${t.material.slug}`} className="link-underline text-ink">
                {t.material.name_ru}
              </Link>
              .{" "}
            </>
          )}
          {t.technique && <>Техника в описаниях предметов: {t.technique.name_ru}.</>}
        </p>
      )}

      <SourcesList sources={t.sources} />

      <p>
        <Link href={GLOSSARY_PATH} className="text-sm text-muted link-underline">
          ← Все термины словаря
        </Link>
      </p>
    </article>
  );
}
