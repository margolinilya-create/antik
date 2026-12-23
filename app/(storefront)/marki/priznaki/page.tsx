import type { Metadata } from "next";
import Link from "next/link";
import { listDatingClues } from "@/lib/queries/marks";
import { ConfidenceBadge } from "@/components/reference/ConfidenceBadge";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLinkListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { formatYears } from "@/lib/reference/years";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return pageMeta({
    path: "/marki/priznaki",
    title: "Датирующие надписи на фарфоре: Made in, Bavaria, West Germany и другие",
    description:
      "Надписи рядом с маркой, которые сужают датировку фарфора: Made in Germany, Bavaria, West Germany, Occupied Japan и другие — с годами употребления и источниками.",
  });
}

export default async function CluesPage() {
  const clues = await listDatingClues();
  return (
    <div className="space-y-7 sm:space-y-10">
      {clues.length > 0 && (
        <JsonLd
          data={buildLinkListJsonLd(clues.map((c) => ({ url: `/marki/priznaki/${c.slug}`, name: c.phrase })))}
        />
      )}
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: "Датирующие надписи", url: "/marki/priznaki" },
          ]}
        />
        <KnowledgeNav active="marks" />
      </div>
      <header className="max-w-3xl">
        <p className="eyebrow text-accent">Справочник марок</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Датирующие надписи
        </h1>
        <p className="mt-6 text-[1.02rem] leading-relaxed text-muted">
          Надпись рядом с маркой — страна, «ручная роспись», название государства — употреблялась в
          определённые годы. Даже если сама марка неизвестна, такая надпись сужает датировку предмета.
        </p>
      </header>
      {clues.length > 0 ? (
        <ul className="divide-y divide-line border-y border-line">
          {clues.map((c) => (
            <li key={c.slug} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-4">
              <Link href={`/marki/priznaki/${c.slug}`} className="inline-flex min-h-11 items-center font-display text-lg text-ink hover:text-accent">
                «{c.phrase}»
              </Link>
              <span className="flex items-center gap-3 text-sm text-faint">
                {formatYears(c.year_from, c.year_to)}
                <ConfidenceBadge level={c.confidence} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
          Надписей пока нет.
        </p>
      )}
    </div>
  );
}
