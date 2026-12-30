import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getClueSlugs, getDatingClue } from "@/lib/queries/marks";
import { ConfidenceBadge } from "@/components/reference/ConfidenceBadge";
import { MarkCard } from "@/components/reference/MarkCard";
import { SourcesList } from "@/components/reference/SourcesList";
import { RichText } from "@/components/content/RichText";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { pageMeta } from "@/lib/seo/meta";
import { clueTitle, isClueIndexable } from "@/lib/seo/reference";
import { stripBrand } from "@/lib/seo/title";
import { truncateMeta } from "@/lib/seo/item-meta";
import { formatYears } from "@/lib/reference/years";

export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getClueSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const c = await getDatingClue((await params).slug);
  if (!c) return { title: "Надпись не найдена", robots: { index: false, follow: false } };
  const years = formatYears(c.year_from, c.year_to);
  // Тонкая надпись: noindex, follow без canonical и og:url — как тонкая марка (§8).
  const indexable = isClueIndexable(c);
  return pageMeta({
    path: indexable ? `/marki/priznaki/${c.slug}` : null,
    title: c.seo_title?.trim() ? stripBrand(c.seo_title.trim()) : clueTitle(c),
    description: truncateMeta(
      c.seo_description?.trim() ||
        `Надпись «${c.phrase}» на фарфоре — ${years}. Что она означает, как по ней датировать предмет и на каких марках встречается.`,
    ),
    ogType: "article",
    modifiedTime: c.updated_at,
    robots: indexable ? undefined : { index: false, follow: true },
  });
}

export default async function CluePage({ params }: { params: Params }) {
  const c = await getDatingClue((await params).slug);
  if (!c) notFound();

  return (
    <article className="space-y-7 sm:space-y-10">
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: "Датирующие надписи", url: "/marki/priznaki" },
            { name: c.phrase, url: `/marki/priznaki/${c.slug}` },
          ]}
        />
        <KnowledgeNav active="marks" />
      </div>
      <header className="max-w-3xl">
        <p className="eyebrow text-accent">Датирующая надпись</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          «{c.phrase}»
        </h1>
        <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
          {formatYears(c.year_from, c.year_to)}
          <ConfidenceBadge level={c.confidence} />
        </p>
      </header>

      {c.explanation_ru?.trim() && (
        <section className="max-w-3xl">
          <RichText text={c.explanation_ru} />
        </section>
      )}

      {c.marks.length > 0 && (
        <section aria-labelledby="marks-title">
          <h2 id="marks-title" className="mb-8 border-b border-line pb-4 text-2xl font-light tracking-tight">
            Марки с этой надписью
          </h2>
          <p className="mb-5 max-w-3xl text-sm text-muted">Период для надписи и годы применения конкретного клейма могут различаться. Сверьте остальные детали знака.</p>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {c.marks.map((m) => (
              <MarkCard key={`${m.maker_slug}/${m.slug}`} mark={m} />
            ))}
          </div>
        </section>
      )}

      <SourcesList sources={c.sources} />
    </article>
  );
}
