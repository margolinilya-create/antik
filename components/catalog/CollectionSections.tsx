import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { imageUrl } from "@/lib/supabase/storage";
import type { showcaseCovers } from "@/lib/queries/showcase";
import { CatalogSearch } from "./CatalogSearch";

type Props = {
  categories: { slug: string; name_ru: string }[];
  covers: Awaited<ReturnType<typeof showcaseCovers>>;
  compact?: boolean;
};

export function CollectionSections({ categories, covers, compact }: Props) {
  return (
    <section id="collection-sections" className={compact ? "collection-compact scroll-mt-24" : "sections-page"} aria-labelledby="collection-title">
      <div className="collection-heading">
        {compact ? (
          <>
            <h2 id="collection-title" className="font-display text-[clamp(1.6rem,3vw,2.5rem)] leading-tight">
              <Link href="/sections" className="hover:text-accent">
                <span className="hidden sm:inline">Разделы коллекции</span>
                <span className="sm:hidden">Коллекция</span>
              </Link>
            </h2>
            <Link href="/sections" className="gallery-text-link sm:hidden">
              Все разделы <ArrowUpRight size={16} aria-hidden />
            </Link>
          </>
        ) : (
          <h1 id="collection-title" className="font-display text-[clamp(1.7rem,8vw,3.5rem)] leading-tight">Коллекция RELIQUA</h1>
        )}
        <CatalogSearch />
      </div>
      {categories.length > 0 && (
        <div className="collection-grid">
          {categories.map(({ slug, name_ru }, i) => {
            const cover = covers.find((entry) => entry.category_slug === slug);
            return (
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
                <span className="tile-name">{name_ru}</span>
                <ArrowUpRight size={16} aria-hidden className="shrink-0 text-accent" />
              </Link>
            );
          })}
          {compact && categories.length % 2 === 1 && (
            <Link href="/catalog" className="flex items-center justify-between gap-1 bg-surface px-3 font-display text-xl sm:hidden">
              Весь каталог <ArrowUpRight size={18} aria-hidden />
            </Link>
          )}
        </div>
      )}
      {!compact && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-6">
          <Link className="gallery-primary" href="/catalog">Весь каталог <ArrowRight size={18} aria-hidden /></Link>
          <Link className="gallery-text-link" href="/concierge">Подбор под запрос</Link>
        </div>
      )}
    </section>
  );
}
