import Link from "next/link";
import type { BrandListItem } from "@/lib/queries/makers";
import { formatItemCount } from "@/lib/format";

/**
 * «Имена и мастера» — designer/maker spotlight (à la Puces «Icons of Design»).
 * Editorial authority block: short profile cards linking to the maker page.
 */
export function MakerSpotlight({ makers }: { makers: BrandListItem[] }) {
  if (makers.length === 0) return null;
  return (
    <section>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-min grow basis-0">
          <p className="eyebrow text-accent">Имена и мастера</p>
          <h2 className="mt-2 font-display text-2xl font-medium tracking-tight sm:text-3xl">
            Мануфактуры и авторы
          </h2>
        </div>
        <Link
          href="/brands"
          className="gallery-text-link shrink-0 whitespace-nowrap"
        >
          Все имена →
        </Link>
      </div>
      <div className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {makers.map((m) => (
          <Link
            key={m.slug}
            href={`/maker/${m.slug}`}
            className="group flex min-w-0 flex-col bg-bg p-7 transition-colors hover:bg-surface"
          >
            <h3 className="font-display text-xl font-medium leading-snug text-ink transition-colors group-hover:text-accent [overflow-wrap:anywhere]">
              {m.name_ru}
            </h3>
            <p className="mt-1 text-xs leading-5 uppercase tracking-[0.06em] text-faint">
              {[m.country, m.founded].filter(Boolean).join(" · ")}
            </p>
            {m.tagline_ru && (
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
                {m.tagline_ru}
              </p>
            )}
            <span className="mt-auto pt-4 text-[0.8125rem] leading-5 text-accent">
              {m.item_count > 0 ? `${formatItemCount(m.item_count)} в коллекции →` : "О мануфактуре →"}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

