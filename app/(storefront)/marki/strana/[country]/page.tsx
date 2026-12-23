import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listReferenceFactories } from "@/lib/queries/marks";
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
  return pageMeta({
    path: `/marki/strana/${country.slug}`,
    title: countryTitle(country),
    description: `Марки и клейма ${country.adjective_gen} фарфора: ${names}. Годы использования марок, надписи и признаки датировки с источниками.`,
  });
}

export default async function CountryPage({ params }: { params: Params }) {
  const data = await load((await params).country);
  if (!data) notFound();
  const { country, factories } = data;

  return (
    <div className="space-y-7 sm:space-y-10">
      <JsonLd
        data={buildLinkListJsonLd(factories.map((f) => ({ url: `/marki/${f.slug}`, name: f.name_ru })))}
      />
      <div className="space-y-3">
        <Breadcrumbs
          crumbs={[
            { name: "Главная", url: "/" },
            { name: "Коллекционеру", url: "/collectors" },
            { name: "Клейма", url: "/marki" },
            { name: country.name_ru, url: `/marki/strana/${country.slug}` },
          ]}
        />
        <KnowledgeNav active="marks" />
      </div>
      <header className="max-w-3xl">
        <p className="eyebrow text-accent">Справочник марок · {country.name_ru}</p>
        <h1 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Клейма {country.adjective_gen} фарфора
        </h1>
      </header>
      <section aria-labelledby="factories-title">
        <h2 id="factories-title" className="border-b border-line pb-4 text-2xl font-light tracking-tight">
          Фабрики
        </h2>
        <ul className="divide-y divide-line">
          {factories.map((f) => (
            <li key={f.slug} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
              <div>
                <Link href={`/marki/${f.slug}`} className="inline-flex min-h-11 items-center font-display text-lg text-ink hover:text-accent">
                  {f.name_ru}
                </Link>
                {f.name_original && f.name_original.trim().toLowerCase() !== f.name_ru.trim().toLowerCase() && <span className="ml-2 text-sm text-muted">{f.name_original}</span>}
              </div>
              <span className="text-sm text-faint">
                {[f.city, f.active_from || f.active_to ? formatYears(f.active_from, f.active_to) : null, f.mark_count > 0 ? `марок: ${f.mark_count}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
