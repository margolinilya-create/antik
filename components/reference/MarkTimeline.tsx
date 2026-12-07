import Link from "next/link";
import { barPosition, formatYears, timelineSpan } from "@/lib/reference/years";
import type { MarkSummary } from "@/lib/reference/types";

/**
 * Хронология марок фабрики: полоса на марку. Открытый край («с 1949», «до 1891») — градиент.
 * Марки без лет на шкалу не попадают; без единого года — компонента нет.
 */
export function MarkTimeline({ marks }: { marks: MarkSummary[] }) {
  const dated = marks.filter((m) => m.year_from != null || m.year_to != null);
  const span = timelineSpan(dated);
  if (!span) return null;
  return (
    <figure className="border border-line bg-surface/60 px-4 py-5 sm:px-6">
      <figcaption className="eyebrow mb-4">Хронология марок</figcaption>
      <div className="mb-3 flex justify-between text-[0.7rem] tabular-nums text-faint">
        <span>{span.min}</span>
        <span>{span.max}</span>
      </div>
      <ol className="space-y-2.5">
        {dated.map((m) => {
          const p = barPosition(span, m.year_from, m.year_to);
          const years = formatYears(m.year_from, m.year_to);
          const fade = [
            p.openStart ? "transparent" : "var(--color-accent-soft)",
            "var(--color-accent-soft)",
            p.openEnd ? "transparent" : "var(--color-accent-soft)",
          ];
          return (
            <li key={m.slug} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,14rem)_1fr]">
              <Link
                href={`/marki/${m.maker_slug}/${m.slug}`}
                className="truncate text-sm text-ink hover:text-accent"
                aria-label={`${m.name_ru}, ${years}`}
              >
                {m.name_ru}
              </Link>
              <div className="relative h-2.5 bg-elevated" aria-hidden="true">
                <span
                  className="absolute inset-y-0"
                  style={{
                    left: `${p.leftPct}%`,
                    width: `${p.widthPct}%`,
                    background: `linear-gradient(to right, ${fade.join(", ")})`,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
