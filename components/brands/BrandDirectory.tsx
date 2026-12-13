import Image from "next/image";
import Link from "next/link";
import type { KnowledgeBrand } from "@/lib/knowledge/brands";
import { formatItemCount } from "@/lib/format";
import { BrandSource } from "./BrandSource";

export function BrandDirectory({ brands }: { brands: KnowledgeBrand[] }) {
  const columns = brands.length === 1 ? "max-w-lg" : brands.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className={"grid gap-px border border-line bg-bg " + columns}>
      {brands.map((brand) => (
        <article key={brand.slug} className="group relative flex min-w-0 flex-col bg-bg p-6 outline outline-1 outline-line transition-colors hover:bg-surface sm:p-7">
          <h2 className="font-display text-2xl font-medium leading-snug tracking-tight [overflow-wrap:anywhere] group-hover:text-accent">
            <Link href={brand.href} className="after:absolute after:inset-0 after:z-10">{brand.name_ru}</Link>
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            {[...new Set([brand.country, brand.city, brand.founded].filter(Boolean))].join(" · ")}
          </p>
          {brand.name_original && brand.name_original !== brand.name_ru && <p className="mt-1 text-xs leading-5 text-muted">{brand.name_original}</p>}
          {brand.identity && (
            <figure className="mt-4">
              <Image
                src={brand.identity.src}
                alt={brand.identity.alt}
                width={brand.identity.width}
                height={brand.identity.height}
                sizes="128px"
                className={"h-auto max-h-14 w-auto max-w-32 object-contain" + (brand.identity.needsDarkBackground ? " bg-ink p-2" : "")}
              />
              <figcaption className="mt-2 text-xs leading-5 text-muted">
                <p>{brand.identity.caption}</p>
                {brand.identity.credit && <p>{brand.identity.credit}</p>}
                <BrandSource href={brand.identity.sourceUrl} label="Источник изображения" className="relative z-20" />
              </figcaption>
            </figure>
          )}
          {brand.tagline_ru && <p className="mt-4 text-base leading-relaxed text-muted">{brand.tagline_ru}</p>}
          <div className="mt-auto pt-5">
            {(brand.item_count > 0 || brand.mark_count > 0) && (
              <p className="mb-2 text-xs leading-5 text-muted">
                {[brand.mark_count > 0 ? "Клейм: " + brand.mark_count : "", brand.item_count > 0 ? formatItemCount(brand.item_count) + " в коллекции" : ""].filter(Boolean).join(" · ")}
              </p>
            )}
            <span className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-line underline-offset-4">
              {brand.href.startsWith("/marki/") ? "История и клейма" : "История бренда"}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}
