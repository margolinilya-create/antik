import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/supabase/storage";
import { formatYears } from "@/lib/reference/years";
import type { MarkSummary } from "@/lib/reference/types";
import { markGuide, illustrationLabel } from "@/lib/reference/guide";

/**
 * Карточка марки: фото целиком (object-contain на паспарту, §2.3), без фото — надпись марки.
 * `compact` — для блока «Клеймо» на карточке предмета и списков «с чем путают».
 */
export function MarkCard({ mark, compact = false }: { mark: MarkSummary; compact?: boolean }) {
  const years = formatYears(mark.year_from, mark.year_to, {
    approximate: mark.is_approximate,
    periodText: mark.year_from || mark.year_to ? null : mark.period_text,
  });
  const guide = markGuide(mark.image_path);
  return (
    <Link
      href={`/marki/${mark.maker_slug}/${mark.slug}`}
      aria-label={[mark.name_ru, mark.maker_name_ru, years, illustrationLabel(mark)].filter(Boolean).join(" · ")}
      className={`group relative min-w-0 ${compact ? "flex items-center gap-4" : "block k-card"}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-surface ${
          compact ? "size-20" : "aspect-square"
        }`}
      >
        {mark.image_path ? (
          <Image
            src={imageUrl(mark.image_path, { width: compact ? 200 : 500 })}
            alt={`${guide?.label ?? "Марка"} · ${mark.maker_name_ru} · ${mark.name_ru}`}
            fill
            sizes={compact ? "80px" : "(max-width: 768px) 50vw, 280px"}
            className="object-contain p-3"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center p-3 text-center font-display text-sm leading-snug text-muted"
          >
            {mark.inscription_text ?? mark.name_ru}
          </span>
        )}
        <span className="pointer-events-none absolute inset-0 border border-transparent transition-colors duration-500 group-hover:border-ink/20" />
      </div>
      {!compact && <div className="k-card-date">{years}<small>{illustrationLabel(mark)}</small></div>}
      <div className={compact ? "min-w-0" : "min-w-0 pt-3"}>
        <p className="text-xs leading-5 uppercase tracking-[0.04em] text-faint [overflow-wrap:anywhere]">{mark.maker_name_ru}</p>
        <h3 className="mt-1 font-display text-base font-medium leading-snug text-ink transition-colors group-hover:text-accent [overflow-wrap:anywhere] sm:text-lg">
          {mark.name_ru}
        </h3>
        {compact && <p className="mt-1 text-[0.8125rem] leading-5 text-muted [overflow-wrap:anywhere]">
          {years}{illustrationLabel(mark) && <span className="block text-xs text-accent">{illustrationLabel(mark)}</span>}
        </p>}
      </div>
    </Link>
  );
}

