import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { formatItemCount } from "@/lib/format";
import { sectionCount } from "@/lib/format/collection";
import { imageUrl } from "@/lib/supabase/storage";
import { searchItems } from "@/lib/queries/items";
import { bestEffort } from "@/lib/queries/result";
import type { SearchResult } from "@/types/database";
import { CatalogSearch } from "./CatalogSearch";

type Category = { slug: string; name_ru: string };
const highlights = ["zhivopis", "farfor", "steklo", "skulptura", "serebro-i-metally"];
const coverSlugs: Record<string, string> = {
  farfor: "dama-i-kavaler-volkstedt",
  steklo: "biches-lalique",
};

export async function collectionSections(categories: Category[], result: SearchResult, compact = false) {
  // Приоритет у четырёх разделов витрины. Остальные идут в порядке из админки.
  const rank = (c: Category) => {
    const index = highlights.indexOf(c.slug);
    return index === -1 ? highlights.length : index;
  };
  const ordered = [...categories].sort((a, b) => rank(a) - rank(b));
  return Promise.all(ordered.map(async (category, i) => {
    const count = result.facets.categories.find((f) => f.slug === category.slug)?.count ?? 0;
    const choice = coverSlugs[category.slug];
    const inStock = (item: SearchResult["items"][number]) =>
      item.category === category.name_ru && item.status === "in_stock" && item.image;
    const available = result.items.filter(inStock);
    const preferred = available.find((item) => item.slug === choice);
    let cover = preferred?.image ?? available[0]?.image ?? null;
    if ((compact || i < 4) && count > 0 && (!cover || (choice && !preferred))) {
      // Снятый с продажи предмет заменяем доступным из того же раздела.
      cover = await bestEffort(async () => {
        const { items } = await searchItems({ category: category.slug, limit: choice ? 24 : 6, sort: "newest" });
        return items.find((item) => item.slug === choice && inStock(item))?.image
          ?? items.find(inStock)?.image ?? items.find((item) => item.image)?.image ?? null;
      }, cover);
    }
    return { ...category, count, cover };
  }));
}

type Props = {
  sections: Awaited<ReturnType<typeof collectionSections>>;
  total: number;
  compact?: boolean;
};

export function CollectionSections({ sections, total, compact }: Props) {
  const count = formatItemCount(total);
  return (
    <section id="collection-sections" className={compact ? "collection-compact scroll-mt-24" : "sections-page"} aria-labelledby="collection-title">
      <div className="collection-heading">
        {compact ? (
          <>
            <div className="flex items-center gap-5">
              <h2 id="collection-title" className="font-display text-[clamp(1.6rem,3vw,2.5rem)] leading-tight">
                <Link href="/sections" className="hover:text-accent">
                  <span className="hidden sm:inline">Разделы коллекции</span>
                  <span className="sm:hidden">Коллекция</span>
                </Link>
              </h2>
              <span className="hidden text-sm text-muted lg:inline">{count}</span>
            </div>
            <Link href="/sections" className="gallery-text-link sm:hidden">
              {sections.length === 1 ? "Все разделы" : `Все ${sectionCount(sections.length)}`} <ArrowUpRight size={16} aria-hidden />
            </Link>
          </>
        ) : (
          <div>
            <h1 id="collection-title" className="font-display text-[clamp(1.7rem,8vw,3.5rem)] leading-tight">Коллекция RELIQUA</h1>
            <p className="mt-2 text-sm text-muted sm:text-base">{count} {sections.length > 0 && sectionCount(sections.length, true)}</p>
          </div>
        )}
        <CatalogSearch />
      </div>
      {sections.length > 0 && (
        <div className="collection-grid">
          {sections.map(({ slug, name_ru, count, cover }, i) => (
            <Link href={`/category/${slug}`} key={slug} className={`collection-tile${!compact && i >= 3 ? " secondary-tile" : ""}`}>
              {(compact || i < 4) && (
                <div className="tile-photo">
                  {cover ? (
                    <Image src={imageUrl(cover.storage_path, { width: 900 })} alt="" fill
                      sizes={compact ? "(min-width: 640px) 118px, 42vw" : "(min-width: 1280px) 380px, (min-width: 640px) 31vw, 42vw"}
                      className="object-contain" />
                  ) : <span aria-hidden className="font-display text-4xl text-accent">✦</span>}
                </div>
              )}
              <span className="tile-name">
                {name_ru} <span className="ml-0.5 align-middle font-sans text-xs text-muted">{count}</span>
              </span>
              <ArrowUpRight size={16} aria-hidden className="shrink-0 text-accent" />
            </Link>
          ))}
          {compact && sections.length % 2 === 1 && (
            <Link href="/catalog" className="flex items-center justify-between gap-1 bg-surface px-3 font-display text-xl sm:hidden">
              Весь каталог <ArrowUpRight size={18} aria-hidden />
            </Link>
          )}
        </div>
      )}
      {!compact && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-6">
          <Link className="gallery-primary" href="/catalog">{total > 1 ? `Все ${count}` : "Весь каталог"} <ArrowRight size={18} aria-hidden /></Link>
          <Link className="gallery-text-link" href="/concierge">Подбор под запрос</Link>
        </div>
      )}
    </section>
  );
}
