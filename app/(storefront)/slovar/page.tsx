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
  if (queryOf(await searchParams)) {
    return pageMeta({ path: null, title: TITLE, description: DESCRIPTION, robots: { index: false, follow: true } });
  }
  return pageMeta({ path: GLOSSARY_PATH, title: TITLE, description: DESCRIPTION });
}

export default async function GlossaryPage({ searchParams }: { searchParams: SearchParams }) {
  const q = queryOf(await searchParams);
  const terms = await listGlossaryTerms(q || undefined);
  const groups = groupByLetter(terms);

  return (
    <div className="space-y-12">
      {!q && terms.length > 0 && (
        <JsonLd
          data={buildLinkListJsonLd(terms.map((t) => ({ url: `${GLOSSARY_PATH}/${t.slug}`, name: t.term_ru })))}
        />
      )}
      <div className="space-y-5">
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
        <p className="eyebrow text-accent">Справочник</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Словарь фарфора
        </h1>
        <p className="mt-6 text-[1.02rem] leading-relaxed text-muted">
          Термины, которые встречаются в описаниях предметов и в справочнике марок: из чего сделан фарфор, как
          его расписывают и как читать клеймо. Каждое определение — со ссылками на источники.
        </p>
      </header>

      <form action={GLOSSARY_PATH} method="get" role="search" aria-label="Поиск по словарю" className="flex max-w-xl flex-wrap items-end gap-4">
        <label className="min-w-0 flex-1 text-sm text-muted">
          Термин или его часть
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={100}
            placeholder="Например: бисквит, кобальт, люстр"
            className="mt-1 w-full border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent"
          />
        </label>
        <button
          type="submit"
          className="bg-ink px-6 py-2.5 text-sm uppercase tracking-[0.14em] text-bg transition-colors hover:bg-accent"
        >
          Найти
        </button>
        {q && (
          <Link href={GLOSSARY_PATH} className="pb-2 text-sm text-muted link-underline">
            Сбросить
          </Link>
        )}
      </form>

      {groups.length > 1 && !q && (
        <nav aria-label="Буквы словаря" className="flex flex-wrap gap-1">
          {groups.map((g, i) => (
            <a
              key={g.letter}
              href={`#bukva-${i}`}
              className="inline-flex min-h-6 min-w-8 items-center justify-center border border-line px-2 text-sm text-ink hover:border-accent hover:text-accent"
            >
              {g.letter}
            </a>
          ))}
        </nav>
      )}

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
                    <Link href={`${GLOSSARY_PATH}/${t.slug}`} className="font-display text-lg text-ink hover:text-accent">
                      {t.term_ru}
                    </Link>
                    {t.term_original && <span className="ml-2 text-sm text-faint">{t.term_original}</span>}
                    {t.short_def_ru && <p className="mt-1 text-sm leading-relaxed text-muted">{t.short_def_ru}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          {q ? "По этому запросу терминов нет." : "Словарь наполняется: первые термины появятся в ближайшее время."}
        </p>
      )}
    </div>
  );
}
