import Link from "next/link";
import { ArrowRight, Hourglass, Info } from "lucide-react";
import { CONFIDENCE } from "@/lib/reference/vocab";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getClueSlugs, getDatingClue } from "@/lib/queries/marks";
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

  const [sample, ...more] = c.marks;
  const confidence = CONFIDENCE[c.confidence];
  return (
    <article className="k-page k-clue-page">
      <Breadcrumbs structuredOnly
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: "Датирующие надписи", url: "/marki/priznaki" },
            { name: c.phrase, url: `/marki/priznaki/${c.slug}` },
          ]}
        />
      <KnowledgeNav active="clues" back={{ href: "/marki/priznaki", label: "Надписи" }} />
      <div className={sample ? "k-profile" : "max-w-3xl"}>
        <header>
          <p className="k-label"><Hourglass size={24} strokeWidth={1.3} aria-hidden /> Датирующая надпись</p>
          <h1>{c.phrase}</h1>
          <p className="k-lead">Период для надписи и годы применения конкретного клейма могут различаться. Сверьте остальные детали знака.</p>
          <dl className="k-facts">
            <div><dt>Период</dt><dd>{formatYears(c.year_from, c.year_to)}</dd></div>
            <div><dt>Достоверность</dt><dd><details>
              <summary>{confidence.label} <Info size={15} aria-hidden /></summary>{confidence.hint}
            </details></dd></div>
          </dl>
          <Link className="gallery-text-link mt-4" href="/marki/priznaki">Все надписи <ArrowRight size={17} aria-hidden /></Link>
        </header>
        {sample && <aside className="k-feature k-example">
          <p className="k-label">Клеймо с надписью</p>
          <MarkCard mark={sample} />
        </aside>}
      </div>
      {c.explanation_ru?.trim() && (
        <section className="k-explanation">
          <h2>Как читать надпись</h2>
          <RichText text={c.explanation_ru} />
        </section>
      )}
      {more.length > 0 && (
        <section>
          <h2 className="mb-6">Другие клейма с этой надписью</h2>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {more.map(m => <MarkCard key={m.maker_slug + "/" + m.slug} mark={m} />)}
          </div>
        </section>
      )}
      <SourcesList sources={c.sources} />
    </article>
  );
}
