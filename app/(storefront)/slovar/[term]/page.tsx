import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGlossarySlugs, getGlossaryTerm } from "@/lib/queries/glossary";
import { searchItems } from "@/lib/queries/items";
import { ItemCard } from "@/components/catalog/ItemCard";
import { MarkCard } from "@/components/reference/MarkCard";
import { searchMarks } from "@/lib/queries/marks";
import { headword } from "@/lib/knowledge/related";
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
  const [{ items }, { marks }] = await Promise.all([
    t.material ? searchItems({ material: t.material.slug, limit: 4 }) : { items: [] },
    t.slug === "kobalt" ? searchMarks({ page: 1, color: "cobalt" }) : { marks: [] },
  ]);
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

      {examples.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-2xl">Кобальтовые клейма</h2>
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {examples.map(mark => <MarkCard key={mark.maker_slug + "/" + mark.slug} mark={mark} />)}
          </div>
        </section>
      )}
      {items.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-2xl">Примеры из галереи</h2>
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {items.map(item => <ItemCard key={item.id} item={item} />)}
          </div>
        </section>
      )}
      <Link href={`/search?scope=knowledge&q=${encodeURIComponent(headword(t.term_ru))}`} className="gallery-text-link">Другие материалы по теме →</Link>
      <SourcesList sources={t.sources} />

      <p>
        <Link href={GLOSSARY_PATH} className="text-sm text-muted link-underline">
          ← Все термины словаря
        </Link>
      </p>
    </article>
  );
}
