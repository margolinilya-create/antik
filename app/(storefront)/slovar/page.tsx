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
  const topics = [
    { name: "Материалы", key: "materials", pattern: /фарфор|бисквит|каолин|масса|фаянс|шамот|керамика/i },
    { name: "Роспись и декор", key: "decor", pattern: /роспис|декор|кобальт|эмал|золоч|люстр|деколь|глазур|шинуазри/i },
    { name: "Маркировка", key: "marks", pattern: /клейм|марк[аи]|штамп|монограмм|оттиск|подпис/i },
  ].filter(t => matches.some(m => t.pattern.test(m.term_ru)));
  const topic = topics.find(t => t.key === params.topic);
  const terms = topic ? matches.filter(t => topic.pattern.test(t.term_ru)) : matches;
  const groups = groupByLetter(terms);

  return (
    <div className="space-y-7 sm:space-y-10">
      {!q && !topic && terms.length > 0 && (
        <JsonLd
          data={buildLinkListJsonLd(terms.map((t) => ({ url: `${GLOSSARY_PATH}/${t.slug}`, name: t.term_ru })))}
        />
      )}
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Словарь", url: GLOSSARY_PATH },
          ]}
        />
        <KnowledgeNav active="glossary" />
      </div>
      <header className="max-w-3xl">
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">Словарь фарфора</h1>
      </header>

      <form action={GLOSSARY_PATH} method="get" role="search" aria-label="Поиск по словарю" className="flex max-w-xl flex-wrap items-end gap-4">
        <label className="min-w-40 flex-1 text-sm text-muted">
          Термин или его часть
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={100}
            placeholder="Например: бисквит, кобальт, люстр"
            className="mt-1 w-full border border-line bg-surface px-3 py-2 text-base text-ink focus:border-accent"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 bg-ink px-6 py-2.5 text-sm uppercase tracking-[0.14em] text-bg transition-colors hover:bg-accent"
        >
          Найти
        </button>
        {q && (
          <Link href={GLOSSARY_PATH} className="pb-2 text-sm text-muted link-underline">
            Сбросить
          </Link>
        )}
      </form>

      {!q && topics.length > 0 && (
        <nav aria-label="Темы словаря" className="flex flex-wrap gap-x-6 text-sm">
          {[{ name: "Все термины", key: "" }, ...topics].map(t => (
            <Link key={t.key} href={t.key ? "/slovar?topic=" + t.key : GLOSSARY_PATH}
              aria-current={(topic?.key ?? "") === t.key ? "page" : undefined}
              className="inline-flex min-h-11 items-center hover:underline aria-current:font-semibold aria-current:text-accent">{t.name}</Link>
          ))}
        </nav>
      )}
      {!q && <Alphabet groups={groups} />}

      {groups.length > 0 ? (
        <div className="space-y-10">
          {groups.map((g, i) => (
            <section key={g.letter} id={`bukva-${i}`} aria-labelledby={`bukva-${i}-title`} className="scroll-mt-28">
              <h2 id={`bukva-${i}-title`} className="mb-4 border-b border-line pb-2 font-display text-2xl text-ink">
                {g.letter}
              </h2>
              <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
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
      ) : (
        <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          {q ? "Ничего не найдено. Попробуйте часть слова или другое написание." : "Терминов пока нет."}
        </p>
      )}
    </div>
  );
}
