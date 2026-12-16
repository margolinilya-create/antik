import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/supabase/storage";
import { formatPrice, statusLabel } from "@/lib/format";
import { collectionTitle } from "@/lib/format/collection";
import { FavoriteButton } from "@/components/item/FavoriteButton";
import type { ItemListRow } from "@/types/database";

// Внутри 1280 px остаётся 1240 px. Между колонками 20 px, в каталоге
// с lg есть ещё фильтр (14rem) и отступ 2rem.
const SMALL_SIZES = "(min-width: 40rem) 33vw, calc(50vw - 1.625rem)";
const CARD_SIZES = {
  standard: `(min-width: 80rem) 295px, (min-width: 64rem) calc((100vw - 6.25rem) / 4), ${SMALL_SIZES}`,
  arrivals: `(min-width: 80rem) 400px, ${SMALL_SIZES}`,
  catalog: `(min-width: 80rem) 315px, (min-width: 64rem) calc((100vw - 21rem) / 3), ${SMALL_SIZES}`,
};

/**
 * `eager` — карточка в первом экране (первые 4 в сетке): `loading="eager"` и `fetchPriority="high"`
 * вместо устаревшего в Next 16 `priority`. React 19 при серверном рендере сам поднимает для каждой такой
 * картинки `<link rel="preload" as="image" fetchPriority="high">` в <head> — у каталога и лендингов их 4.
 */
export function ItemCard({
  item,
  eager = false,
  grid = "standard",
}: {
  item: ItemListRow;
  eager?: boolean;
  grid?: keyof typeof CARD_SIZES;
}) {
  const sold = item.status === "sold";
  const year = item.year_made_text?.trim().replace(/^(\d{4}) год$/, "$1");
  return (
    <div className="group relative flex h-full flex-col">
      <div className={`relative shrink-0 overflow-hidden bg-white ${grid === "catalog" ? "aspect-[1.08] lg:aspect-[1.12]" : "aspect-square"}`}>
        <Image
          src={imageUrl(item.image?.storage_path, { width: 700 })}
          alt={item.image?.alt_ru ?? item.title_ru}
          fill
          {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
          sizes={CARD_SIZES[grid]}
          // Contain (never crop): the whole item is always visible, gallery-style.
          className="object-contain"
        />
        {item.status !== "in_stock" && (
          <span className="pointer-events-none absolute left-3 top-3 bg-ink/85 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-bg backdrop-blur">
            {statusLabel[item.status]}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-1.5 sm:pt-3">
        <div className="flex min-h-7 items-center justify-between gap-1">
          <p className="text-xs leading-5 text-muted [overflow-wrap:anywhere] sm:text-sm">
            {item.maker && item.category && <span className="sr-only">{item.category}, </span>}
            {[item.maker ?? item.category, year || item.era].filter(Boolean).join("  —  ")}
            {year && item.era && <span className="sr-only">, {item.era}</span>}
          </p>
          <FavoriteButton item={item} variant="inline" />
        </div>
        <h3 className="font-display text-xl leading-tight text-ink transition-colors group-hover:text-accent sm:text-[clamp(1.3rem,2vw,1.65rem)]">
          <Link href={`/item/${item.slug}`} aria-label={item.title_ru} className="after:absolute after:inset-0 after:z-10">
            {collectionTitle(item.title_ru, item.maker)}
          </Link>
        </h3>
        <p className={`pt-2 text-sm ${sold ? "text-faint line-through" : "text-muted"}`}>
          {formatPrice(item.price, item.currency, item.price_on_request)}
        </p>
      </div>
    </div>
  );
}

