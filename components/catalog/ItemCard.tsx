import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/supabase/storage";
import { formatPrice, statusLabel } from "@/lib/format";
import { FavoriteButton } from "@/components/item/FavoriteButton";
import type { ItemListRow } from "@/types/database";

// Внутри 1280 px остаётся 1240 px. Между колонками 20 px, в каталоге
// с md есть ещё фильтр (13rem, с lg 14rem) и отступ 2rem.
const SMALL_SIZES = "(min-width: 40rem) 33vw, calc(50vw - 1.625rem)";
const CARD_SIZES = {
  standard: `(min-width: 80rem) 295px, (min-width: 64rem) calc((100vw - 6.25rem) / 4), ${SMALL_SIZES}`,
  arrivals: `(min-width: 80rem) 400px, ${SMALL_SIZES}`,
  catalog: `(min-width: 80rem) 231px, (min-width: 64rem) calc((100vw - 21rem) / 3), (min-width: 48rem) calc((100vw - 20rem) / 3), ${SMALL_SIZES}`,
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
  return (
    <div className="group relative flex h-full flex-col">
      <div className="relative aspect-square shrink-0 overflow-hidden bg-white">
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
      <div className="flex flex-1 flex-col pt-3 sm:pt-4">
        {item.category && (
          <p className="text-xs leading-5 uppercase tracking-[0.04em] text-muted [overflow-wrap:anywhere]">
            {item.category}
          </p>
        )}
        <div className="mt-1 flex items-start gap-1">
          <h3 className="min-h-[3.75rem] min-w-0 flex-1 line-clamp-3 [overflow-wrap:anywhere] font-display text-base font-medium leading-5 text-ink transition-colors group-hover:text-accent sm:min-h-14 sm:line-clamp-2 sm:text-xl sm:leading-7">
            <Link href={`/item/${item.slug}`} className="after:absolute after:inset-0 after:z-10">
              {item.title_ru}
            </Link>
          </h3>
          <FavoriteButton item={item} variant="inline" />
        </div>
        {(item.maker || item.era) && <p className="mt-1 text-[0.8125rem] leading-5 text-muted [overflow-wrap:anywhere]">{[item.maker, item.era].filter(Boolean).join(" · ")}</p>}
        <p
          className={`mt-auto pt-2 text-sm sm:pt-3 ${
            sold ? "text-faint line-through" : "text-ink"
          }`}
        >
          {formatPrice(item.price, item.currency, item.price_on_request)}
        </p>
      </div>
    </div>
  );
}

