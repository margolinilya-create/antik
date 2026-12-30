import Image from "next/image";
import { getBrandEditorial } from "@/lib/knowledge/editorial";
import Link from "next/link";
import type { KnowledgeBrand } from "@/lib/knowledge/brands";
import { formatItemCount } from "@/lib/format";
import { groupByLetter } from "@/lib/reference/glossary";
import { Alphabet } from "@/components/knowledge/Alphabet";

export function BrandDirectory({ brands }: { brands: KnowledgeBrand[] }) {
  const groups = groupByLetter(brands.map(b => ({ term_ru: b.name_ru, brand: b })));
  const selected = brands.find(b => b.editorial_key === "meissen" && b.href === "/maker/meissen");
  const photo = selected && getBrandEditorial(selected.slug)?.contextualImage;
  return (
    <>
      <Alphabet groups={groups.map(g => ({ letter: g.letter }))} />
      <div className="k-directory">
      <div>
      {groups.map(({ letter, terms }, index) => (
        <section key={letter} id={`bukva-${index}`} className="k-index">
          <h2 className="font-display text-4xl text-accent">{letter}</h2>
          <div className="k-entries">
            {terms.map(({ brand: b }) => (
              <article key={b.slug} className="min-w-0">
                <h3 className="font-display text-2xl leading-tight">
                  <Link href={b.href} className="inline-flex min-h-11 items-center hover:text-accent hover:underline">{b.name_ru}</Link>
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {[...new Set([b.name_original?.trim().toLowerCase() !== b.name_ru.trim().toLowerCase() && b.name_original,
                    b.country, b.city, b.founded].filter(Boolean))].join(" · ")}
                </p>
                <div className="flex flex-wrap items-center gap-x-6 text-sm">
                  {b.mark_count > 0 && <Link href={`/marki/${b.slug}#brand-marks`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">Клейм: {b.mark_count}</Link>}
                  {b.item_count > 0 && <Link href={`/catalog?maker=${encodeURIComponent(b.slug)}`} className="inline-flex min-h-11 items-center hover:underline">{formatItemCount(b.item_count)} в коллекции</Link>}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
      </div>
      {selected && photo && (
        <aside className="k-feature">
          <p className="k-label">Мануфактура</p>
          <Image src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} sizes="260px" />
          <h2>Meissen</h2>
          <p>{[selected.city, selected.country, selected.founded].filter(Boolean).join(" · ")}</p>
          <p className="text-xs">{photo.caption}</p>
          <Link className="gallery-text-link" href={selected.href + "#brand-history"}>История мануфактуры →</Link>
        </aside>
      )}
      </div>
    </>
  );
}
