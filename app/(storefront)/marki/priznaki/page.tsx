import { ArrowRight } from "lucide-react";
import { Alphabet } from "@/components/knowledge/Alphabet";
import { DirectorySearch } from "@/components/knowledge/DirectorySearch";
import { groupByLetter } from "@/lib/reference/glossary";
import { normalizeKnowledgeText } from "@/lib/knowledge/search";
import type { Metadata } from "next";
import Link from "next/link";
import { listDatingClues } from "@/lib/queries/marks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLinkListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { formatYears } from "@/lib/reference/years";

export const revalidate = 3600;

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return pageMeta({
    path: q ? null : "/marki/priznaki",
    ...(q ? { robots: { index: false, follow: true } } : {}),
    title: "Датирующие надписи на фарфоре: Made in, West Germany и другие",
    description:
      "Надписи рядом с маркой, которые сужают датировку фарфора: Made in Germany, West Germany, Occupied Japan и другие — с годами употребления и источниками.",
  });
}

export default async function CluesPage({ searchParams }: Props) {
  const [all, params] = await Promise.all([listDatingClues(), searchParams]);
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const needle = normalizeKnowledgeText(q);
  const clues = all.filter(c => normalizeKnowledgeText(c.phrase).includes(needle));
  const groups = groupByLetter(clues.map(c => ({ ...c, term_ru: c.phrase })));
  const example = clues.find(c => c.slug === "made-in-germany");
  return (
    <div className="k-page k-clues-page">
      {clues.length > 0 && (
        <JsonLd
          data={buildLinkListJsonLd(clues.map((c) => ({ url: `/marki/priznaki/${c.slug}`, name: c.phrase })))}
        />
      )}
      <Breadcrumbs structuredOnly
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: "Датирующие надписи", url: "/marki/priznaki" },
          ]}
        />
      <KnowledgeNav active="clues" />
      <header className="k-intro">
        <div>
          <p className="k-label">Надписей · {clues.length}</p>
          <h1>Датирующие надписи</h1>
          <p className="k-lead">Страна изготовления или пометка фабрики помогает уточнить, когда был сделан предмет.</p>
        </div>
        <DirectorySearch path="/marki/priznaki" query={q} label="Поиск по надписям" hint="Текст надписи" />
      </header>
      <Alphabet groups={groups.map(g => ({ letter: g.letter }))} />
      {groups.length ? (
        <div className="k-directory">
          <div>
            <div className="k-clue-row k-label"><span>Надпись</span><span>Период</span></div>
            {groups.map((group, i) => (
              <ul key={group.letter} className="scroll-mt-40" id={"bukva-" + i}>
                {group.terms.map(c => (
                  <li key={c.slug}>
                    <Link className="k-clue-row" href={"/marki/priznaki/" + c.slug}>
                      <span className="k-display">«{c.phrase}»</span>
                      <span>{formatYears(c.year_from, c.year_to)}</span>
                      <ArrowRight size={17} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
          {example && <aside className="k-feature">
            <p className="k-label">Пример надписи</p>
            <h2>{example.phrase}</h2>
            <p>Период · {formatYears(example.year_from, example.year_to)}</p>
            <Link href={"/marki/priznaki/" + example.slug} className="gallery-text-link">Как датировать →</Link>
          </aside>}
        </div>
      ) : <p>{q ? "Совпадений нет. Введите часть надписи." : "Надписей пока нет."}</p>}
    </div>
  );
}
