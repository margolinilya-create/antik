import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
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
  const params = await searchParams;
  const q = queryOf(params);
  const country = typeof params.country === "string" ? params.country : "";
  return pageMeta({
    path: q || country ? null : "/brands",
    title: TITLE,
    description: DESCRIPTION,
    ...(q || country ? { robots: { index: false, follow: true } } : {}),
  });
}

export default async function BrandsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = queryOf(params);
  const country = typeof params.country === "string" ? params.country : "";
  if (params.country === "") redirect(q ? "/brands?q=" + encodeURIComponent(q) : "/brands");
  const allBrands = await listKnowledgeBrands();
  const countries = [...new Set(allBrands.flatMap(b => b.country ? [b.country] : []))].sort((a,b) => a.localeCompare(b, "ru"));
  const brands = (q ? findKnowledgeBrands(allBrands, q) : allBrands).filter(b => !country || b.country === country);
  return (
    <div className="space-y-7 sm:space-y-10">
      <div className="space-y-3">
        <Breadcrumbs crumbs={[
          { name: "Главная", url: "/" },
          { name: "Коллекционеру", url: "/collectors" },
          { name: "Бренды", url: "/brands" },
        ]} />
        <KnowledgeNav active="brands" />
      </div>
      <BrandHeader title="Бренды и мануфактуры" />
      <section aria-label="Поиск мануфактуры" className="max-w-3xl">
        <form action="/brands" method="get" role="search" aria-label="Поиск по брендам" className="grid grid-cols-1 gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <label className="min-w-0 text-sm text-muted">Страна
            <select key={country} name="country" defaultValue={country} className="mt-2 block h-[50px] w-full border border-line bg-surface px-3 text-base text-ink">
              <option value="">Все страны</option>
              {countries.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div className="min-w-0">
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
          </div>
        </form>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-muted">
          <p>{q || country ? "Найдено: " : "Мануфактур и мастеров: "}{brands.length}</p>
          {(q || country) && <Link href="/brands" className="gallery-text-link">Сбросить поиск</Link>}
        </div>
      </section>
      {brands.length > 0 ? <BrandDirectory brands={brands} /> : (
        <div className="border border-line bg-surface px-5 py-10 text-base leading-relaxed text-muted">
          <p>{q || country ? "По этому запросу мануфактур не найдено. Попробуйте другое написание имени или название страны." : "Материалы о мануфактурах ещё не опубликованы."}</p>
          {(q || country) && <Link href="/brands" className="gallery-text-link mt-4">Все мануфактуры и мастера</Link>}
        </div>
      )}
    </div>
  );
}
