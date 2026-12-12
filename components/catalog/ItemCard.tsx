import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/supabase/storage";
import { formatPrice, statusLabel } from "@/lib/format";
import { FavoriteButton } from "@/components/item/FavoriteButton";
import type { ItemListRow } from "@/types/database";

/**
 * `eager` — карточка в первом экране (первые 4 в сетке): `loading="eager"` и `fetchPriority="high"`
 * вместо устаревшего в Next 16 `priority`. React 19 при серверном рендере сам поднимает для каждой такой
 * картинки `<link rel="preload" as="image" fetchPriority="high">` в <head> — у каталога и лендингов их 4.
 */
export function ItemCard({ item, eager = false }: { item: ItemListRow; eager?: boolean }) {
  const sold = item.status === "sold";
  return (
    <div className="group relative">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface">
        <Image
          src={imageUrl(item.image?.storage_path, { width: 700 })}
          alt={item.image?.alt_ru ?? item.title_ru}
          fill
          {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 400px"
          // Contain (never crop): the whole item is always visible, gallery-style.
          className="object-contain p-1.5 sm:p-4"
        />
        <span className="pointer-events-none absolute inset-0 border border-line transition-colors duration-500 group-hover:border-ink/20" />
        {item.status !== "in_stock" && (
          <span className="pointer-events-none absolute left-3 top-3 bg-ink/85 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-bg backdrop-blur">
            {statusLabel[item.status]}
          </span>
        )}
        <FavoriteButton item={item} />
      </div>
      <div className="pt-3 sm:pt-4">
        {item.category && (
          <p className="text-[0.65rem] uppercase tracking-[0.08em] text-muted sm:text-xs">
            {item.category}
          </p>
        )}
        <h3 className="mt-2 line-clamp-2 font-display text-lg sm:text-xl font-medium leading-snug text-ink transition-colors group-hover:text-accent">
          <Link href={`/item/${item.slug}`} className="after:absolute after:inset-0 after:z-10">
            {item.title_ru}
          </Link>
        </h3>
        {(item.maker || item.era) && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">{[item.maker, item.era].filter(Boolean).join(" · ")}</p>}
        <p
          className={`mt-2 border-t border-line pt-2 text-sm font-medium tracking-wide sm:mt-3 ${
            sold ? "text-faint line-through" : "text-ink"
          }`}
        >
          {formatPrice(item.price, item.currency, item.price_on_request)}
        </p>
      </div>
    </div>
  );
}
