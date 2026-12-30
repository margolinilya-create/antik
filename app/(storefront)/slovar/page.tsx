import { DirectorySearch } from "@/components/knowledge/DirectorySearch";
import Image from "next/image";
import { coverFor } from "@/lib/journal-covers";
import { glossaryTopics, inGlossaryTopic } from "@/lib/knowledge/glossary";
import { Alphabet } from "@/components/knowledge/Alphabet";
import type { Metadata } from "next";
import Link from "next/link";
import { listGlossaryTerms } from "@/lib/queries/glossary";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLinkListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { GLOSSARY_PATH, groupByLetter } from "@/lib/reference/glossary";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TITLE = "Словарь фарфора: бисквит, глазурь, кобальт и другие термины";
const DESCRIPTION =
  "Термины фарфора и керамики простыми словами: материалы, роспись, глазури и марки — с источниками. Помогает понять описание предмета и определить его по клейму.";

const queryOf = (sp: Record<string, string | string[] | undefined>): string => {
  const v = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  return (v ?? "").trim().slice(0, 100);
};

/** Выдача поиска по словарю — noindex, follow без canonical, как выдача определителя марок (§8). */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  if (queryOf(params) || params.topic) {
    return pageMeta({ path: null, title: TITLE, description: DESCRIPTION, robots: { index: false, follow: true } });
  }
  return pageMeta({ path: GLOSSARY_PATH, title: TITLE, description: DESCRIPTION });
}

export default async function GlossaryPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = queryOf(params);
  const matches = await listGlossaryTerms(q || undefined);
  const topics = glossaryTopics.filter(t => matches.some(m => inGlossaryTopic(t, m.slug)));
  const topic = topics.find(t => t.key === params.topic);
  const terms = topic ? matches.filter(t => inGlossaryTopic(topic, t.slug)) : matches;
  const groups = groupByLetter(terms);
  const example = terms.find(t => t.slug === "kobalt");
  const cover = coverFor("staraya-gzhel-kak-otlichit");

  return (
    <div className="k-page k-terms-page">
      {!q && !topic && terms.length > 0 && (
        <JsonLd
          data={buildLinkListJsonLd(terms.map((t) => ({ url: `${GLOSSARY_PATH}/${t.slug}`, name: t.term_ru })))}
        />
      )}
      <Breadcrumbs structuredOnly
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Словарь", url: GLOSSARY_PATH },
          ]}
        />
      <KnowledgeNav active="glossary" />
      <header className="k-intro">
        <div>
          <p className="k-label">Терминов · {terms.length}</p>
          <h1>Словарь коллекционера</h1>
        </div>
        <DirectorySearch path={GLOSSARY_PATH} query={q} label="Поиск по словарю" hint="Найти термин" />
      </header>

      {!q && topics.length > 0 && (
        <nav aria-label="Темы словаря" className="k-tabs">
          <details className="k-more"><summary>Ещё ↓</summary></details>
          {[{ name: "Все темы", key: "" }, ...topics].map(t => (
            <Link key={t.key} href={t.key ? "/slovar?topic=" + t.key : GLOSSARY_PATH}
              aria-current={(topic?.key ?? "") === t.key ? "page" : undefined}
              className="inline-flex min-h-11 items-center hover:underline aria-current:font-semibold aria-current:text-accent">{t.name}</Link>
          ))}
        </nav>
      )}
      {!q && <Alphabet groups={groups.map(g => ({ letter: g.letter }))} />}

      {groups.length > 0 ? (
        <div className="k-directory">
        <div>
          {groups.map((g, i) => (
            <section key={g.letter} id={`bukva-${i}`} aria-labelledby={`bukva-${i}-title`} className="k-index">
              <h2 id={`bukva-${i}-title`} className="mb-4 border-b border-line pb-2 font-display text-2xl text-ink">
                {g.letter}
              </h2>
              <ul className="k-entries">
                {g.terms.map((t) => (
                  <li key={t.slug}>
                    <Link href={`${GLOSSARY_PATH}/${t.slug}`} className="inline-flex min-h-11 items-center font-display text-xl text-ink hover:text-accent">
                      {t.term_ru}
                    </Link>
                    {t.term_original && <span className="mt-1 block text-sm text-faint">{t.term_original}</span>}
                    {t.short_def_ru && <p className="mt-2 text-base leading-relaxed text-muted">{t.short_def_ru}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {example && cover && (
          <aside className="k-feature">
            <p className="k-label">Термин</p>
            <Image src={cover.src} alt="Гжель. Синяя роспись по белому фарфору" width={260} height={260} />
            <p className="text-xs"><a href={cover.sourceUrl}>{cover.author}</a> · <a href={cover.licenseUrl}>{cover.license}</a></p>
            <h2>Кобальт</h2>
            <p>{example.short_def_ru}</p>
            <Link href={GLOSSARY_PATH + "/" + example.slug} className="gallery-text-link">Читать определение →</Link>
          </aside>
        )}
        </div>
      ) : (
        <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          {q ? "Ничего не найдено. Попробуйте часть слова или другое написание." : "Терминов пока нет."}
        </p>
      )}
    </div>
  );
}
