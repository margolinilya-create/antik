import Link from "next/link";
import type { GlossaryTermSummary } from "@/lib/reference/glossary";
import type { JournalPost } from "@/lib/queries/content";

export function BrandRelated({ terms, posts }: { terms: GlossaryTermSummary[]; posts: JournalPost[] }) {
  if (!terms.length && !posts.length) return null;
  return (
    <section id="brand-related" aria-labelledby="brand-related-title" className="scroll-mt-32 space-y-8">
      <h2 id="brand-related-title" className="font-display text-3xl font-medium tracking-tight sm:text-4xl">По теме</h2>
      <div className={"grid gap-10 " + (terms.length && posts.length ? "lg:grid-cols-2 lg:gap-16" : "max-w-3xl")}>
        {terms.length > 0 && (
          <div>
            <h3 className="mb-5 font-display text-2xl font-medium">Термины</h3>
            <ul className="divide-y divide-line border-y border-line">
              {terms.map((term) => (
                <li key={term.slug}>
                  <Link href={"/slovar/" + term.slug} className="group block py-5">
                    <h4 className="font-display text-xl font-medium leading-snug group-hover:text-accent">{term.term_ru}</h4>
                    {term.short_def_ru && <p className="mt-3 text-base leading-relaxed text-muted">{term.short_def_ru}</p>}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/slovar" className="gallery-text-link mt-4">Все термины</Link>
          </div>
        )}
        {posts.length > 0 && (
          <div>
            <h3 className="mb-5 font-display text-2xl font-medium">Читать в журнале</h3>
            <ul className="divide-y divide-line border-y border-line">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link href={"/journal/" + post.slug} className="group block py-5">
                    <h4 className="font-display text-xl font-medium leading-snug group-hover:text-accent">{post.title_ru}</h4>
                    {post.excerpt_ru && <p className="mt-3 text-base leading-relaxed text-muted">{post.excerpt_ru}</p>}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/journal" className="gallery-text-link mt-4">Все статьи</Link>
          </div>
        )}
      </div>
    </section>
  );
}
