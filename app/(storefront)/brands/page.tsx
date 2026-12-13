import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo/meta";
import { listKnowledgeBrands } from "@/lib/queries/knowledge";
import { findKnowledgeBrands } from "@/lib/knowledge/brands";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { BrandHeader } from "@/components/brands/BrandHeader";
import { BrandDirectory } from "@/components/brands/BrandDirectory";

export const revalidate = 3600;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const TITLE = "Бренды и мануфактуры антиквариата";
const DESCRIPTION = "Мануфактуры и мастера антиквариата: история, фирменные знаки, клейма и источники. Поиск по русскому и оригинальному названию.";

function queryOf(params: Record<string, string | string[] | undefined>): string {
  const value = Array.isArray(params.q) ? params.q[0] : params.q;
  return (value ?? "").trim().slice(0, 100);
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const q = queryOf(await searchParams);
  return pageMeta({
    path: q ? null : "/brands",
    title: TITLE,
    description: DESCRIPTION,
    ...(q ? { robots: { index: false, follow: true } } : {}),
  });
}

export default async function BrandsPage({ searchParams }: { searchParams: SearchParams }) {
  const q = queryOf(await searchParams);
  const allBrands = await listKnowledgeBrands();
  const brands = q ? findKnowledgeBrands(allBrands, q) : allBrands;
  return (
    <div className="space-y-9 sm:space-y-12">
      <div className="space-y-5">
        <Breadcrumbs crumbs={[
          { name: "Главная", url: "/" },
          { name: "Коллекционеру", url: "/collectors" },
          { name: "Бренды", url: "/brands" },
        ]} />
        <KnowledgeNav active="brands" />
      </div>
      <BrandHeader
        title="Бренды и мануфактуры"
        intro="История имён, фирменные знаки и клейма на предметах. Здесь собраны страницы брендов галереи и опубликованные материалы справочника."
      />
      <section aria-label="Поиск мануфактуры" className="max-w-3xl">
        <form action="/brands" method="get" role="search" aria-label="Поиск по брендам">
          <label htmlFor="brand-query" className="mb-2 block text-sm text-muted">Название, страна или город</label>
          <div className="flex items-stretch border border-line bg-surface">
            <input
              id="brand-query"
              key={q}
              type="search"
              name="q"
              defaultValue={q}
              maxLength={100}
              placeholder="Например: Мейсен, Meissen, Германия"
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-ink focus-visible:-outline-offset-2 sm:px-4"
            />
            <button type="submit" className="min-h-12 shrink-0 border-l border-line bg-ink px-5 text-sm text-bg hover:bg-accent">Найти</button>
          </div>
        </form>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-muted">
          <p>{q ? "Найдено: " : "Мануфактур и мастеров: "}{brands.length}</p>
          {q && <Link href="/brands" className="gallery-text-link">Сбросить поиск</Link>}
        </div>
      </section>
      {brands.length > 0 ? <BrandDirectory brands={brands} /> : (
        <div className="border border-line bg-surface px-5 py-10 text-base leading-relaxed text-muted">
          <p>{q ? "По этому запросу мануфактур не найдено. Попробуйте другое написание имени или название страны." : "Материалы о мануфактурах ещё не опубликованы."}</p>
          {q && <Link href="/brands" className="gallery-text-link mt-4">Все мануфактуры и мастера</Link>}
        </div>
      )}
    </div>
  );
}
