import type { MarkSummary } from "@/lib/reference/types";
import { barPosition, formatYears, timelineSpan } from "@/lib/reference/years";
import { imageUrl } from "@/lib/supabase/storage";
import { MarkCard } from "./MarkCard";
import { illustrationLabel } from "@/lib/reference/guide";
import { TimelineChart, Comparison } from "./TimelineChart";

/** Границы, включая текущий год, вычисляются один раз для всей страницы. */
export function MarkTimeline({ marks }: { marks: MarkSummary[] }) {
  const dated = marks.filter((m) => m.year_from != null || m.year_to != null);
  const span = timelineSpan(dated);
  const cards = marks.map(mark => ({
    href: `/marki/${mark.maker_slug}/${mark.slug}`,
    card: <MarkCard mark={mark} />,
  }));
  if (!span) return cards.length ? <Comparison cards={cards} /> : null;

  const rows = dated.map((m) => ({
    href: `/marki/${m.maker_slug}/${m.slug}`,
    name: m.name_ru,
    illustration: illustrationLabel(m),
    from: m.year_from,
    to: m.year_to,
    years: formatYears(m.year_from, m.year_to, { approximate: m.is_approximate }),
    image: m.image_path ? imageUrl(m.image_path, { width: 96 }) : null,
    bar: barPosition(span, m.year_from, m.year_to, span.max),
  }));
  const maker = dated[0].maker_slug;
  return <TimelineChart key={maker} maker={maker} rows={rows} span={span} cards={cards} />;
}
