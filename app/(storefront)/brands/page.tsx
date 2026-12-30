import { DirectorySearch } from "@/components/knowledge/DirectorySearch";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pageMeta } from "@/lib/seo/meta";
import { listKnowledgeBrands } from "@/lib/queries/knowledge";
import { findKnowledgeBrands } from "@/lib/knowledge/brands";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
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
    <div className="k-page k-brands-page">
      <Breadcrumbs structuredOnly crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Бренды", url: "/brands" },
          ]} />
      <KnowledgeNav active="brands" />
      <header className="k-intro">
        <div><p className="k-label">{q || country ? "Найдено" : "Всего"} · {brands.length}</p>
          <h1>Мануфактуры и мастера</h1>
        </div>
        <DirectorySearch path="/brands" query={q} label="Поиск по брендам" hint="Фабрика или мастер">
          <div className="flex items-center justify-between gap-3">
            <select key={country} aria-label="Страна" name="country" defaultValue={country} className="k-country-select">
              <option value="">Все страны</option>
              {countries.map(c => <option key={c}>{c}</option>)}
            </select>
            {country && !q && <Link href="/brands" className="gallery-text-link">Сбросить</Link>}
          </div>
        </DirectorySearch>
      </header>
      {brands.length > 0 ? <BrandDirectory brands={brands} /> : (
        <div className="border border-line bg-surface px-5 py-10 text-base leading-relaxed text-muted">
          <p>{q || country ? "По этому запросу мануфактур не найдено. Попробуйте другое написание имени или название страны." : "Материалы о мануфактурах ещё не опубликованы."}</p>
          {(q || country) && <Link href="/brands" className="gallery-text-link mt-4">Все мануфактуры и мастера</Link>}
        </div>
      )}
    </div>
  );
}
