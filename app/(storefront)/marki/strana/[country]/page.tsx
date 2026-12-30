import { ArrowRight } from "lucide-react";
import { FactorySample } from "@/components/reference/FactorySample";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articlesForMark } from "@/lib/queries/knowledge";
import { MarkCard } from "@/components/reference/MarkCard";
import { ReadingLinks } from "@/components/knowledge/ReadingLinks";
import { truncateMeta } from "@/lib/seo/item-meta";
import { getFactoryReference, listReferenceFactories } from "@/lib/queries/marks";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { KnowledgeNav } from "@/components/knowledge/KnowledgeNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLinkListJsonLd } from "@/lib/seo/jsonld";
import { pageMeta } from "@/lib/seo/meta";
import { countryTitle } from "@/lib/seo/reference";
import { COUNTRIES, countryBySlug } from "@/lib/reference/countries";
import { formatYears } from "@/lib/reference/years";

export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ country: string }>;

export async function generateStaticParams() {
  const factories = await listReferenceFactories();
  const codes = new Set(factories.map((f) => f.country_code));
  return COUNTRIES.filter((c) => codes.has(c.code)).map((c) => ({ country: c.slug }));
}

/** Страна и её фабрики; неизвестная страна или страна без фабрик — null (404). */
async function load(slug: string) {
  const country = countryBySlug(slug);
  if (!country) return null;
  const factories = await listReferenceFactories(country.code);
  return factories.length > 0 ? { country, factories } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await load((await params).country);
  if (!data) return { title: "Страна не найдена", robots: { index: false, follow: false } };
  const { country, factories } = data;
  const names = factories.slice(0, 5).map((f) => f.name_ru).join(", ");
  const single = factories.length === 1 ? factories[0] : null;
  const period = single && (single.active_from || single.active_to)
    ? " (" + formatYears(single.active_from, single.active_to) + ")" : "";
  return pageMeta({
    path: `/marki/strana/${country.slug}`,
    title: countryTitle(country),
    description: truncateMeta(`Клейма ${country.adjective_gen} фарфора. ${names}${period}. Сравните рисунок знака и надписи с примерами, проверьте датировку по источникам.`),
  });
}

export default async function CountryPage({ params }: { params: Params }) {
  const data = await load((await params).country);
  if (!data) notFound();
  const { country, factories } = data;

  const single = factories.length === 1 ? await getFactoryReference(factories[0].slug) : null;
  const posts = single?.marks.length === 1 ? await articlesForMark(single.slug + "/" + single.marks[0].slug) : [];
  return (
    <div className="k-page k-country-page">
      <JsonLd
        data={buildLinkListJsonLd(factories.map((f) => ({ url: `/marki/${f.slug}`, name: f.name_ru })))}
      />
      <Breadcrumbs structuredOnly
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: country.name_ru, url: `/marki/strana/${country.slug}` },
          ]}
        />
      <KnowledgeNav active="marks" back={{ href: "/marki", label: "Клейма" }} />
      <header className="k-country">
        <p className="k-label">Клейма фарфора · {country.name_ru}</p>
        <h1>Клейма {country.adjective_gen} фарфора</h1>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p>Фабрик {factories.length} · Клейм {factories.reduce((n, f) => n + f.mark_count, 0)}</p>
          <Link className="gallery-text-link" href={"/marki?country=" + country.slug}>Все клейма <ArrowRight size={18} aria-hidden /></Link>
        </div>
      </header>
      <section aria-label="Фабрики" className="k-country-grid">
        {[...factories].sort((a, b) => Number(b.slug === "meissen") - Number(a.slug === "meissen") || Number(!!b.identity_mark) - Number(!!a.identity_mark)).map(f => (
          <Link key={f.slug} href={"/marki/" + f.slug}>
            <FactorySample factory={f} />
            <div>
              <h2>{f.name_ru} <ArrowRight size={19} aria-hidden /></h2>
              {f.name_original && f.name_original.toLowerCase() !== f.name_ru.toLowerCase() && <p>{f.name_original}</p>}
              <p>{[f.city, f.active_from || f.active_to ? formatYears(f.active_from, f.active_to) : null,
                f.mark_count ? "Клейм " + f.mark_count : null].filter(Boolean).join(" · ")}</p>
            </div>
          </Link>
        ))}
      </section>
      {!!single?.marks.length && (
        <section>
          <h2>Клейма фабрики</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {single.marks.map(mark => <MarkCard key={mark.slug} mark={mark} />)}
          </div>
        </section>
      )}
      <ReadingLinks posts={posts} />
    </div>
  );
}
