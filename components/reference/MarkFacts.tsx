import { ConfidenceBadge } from "./ConfidenceBadge";
import { formatYears } from "@/lib/reference/years";
import { COLORS, MARK_TYPES, MOTIFS } from "@/lib/reference/vocab";
import type { MarkDetail } from "@/lib/reference/types";

/** Таблица фактов марки. Пустые строки не выводятся — никаких «нет данных». */
export function MarkFacts({ mark }: { mark: MarkDetail }) {
  const colors = mark.colors.filter((c) => Object.hasOwn(COLORS, c)).map((c) => COLORS[c].ru);
  const motifs = mark.motifs.filter((m) => Object.hasOwn(MOTIFS, m)).map((m) => MOTIFS[m]);
  const rows: [string, React.ReactNode][] = [
    [
      "Годы",
      formatYears(mark.year_from, mark.year_to, {
        approximate: mark.is_approximate,
        periodText: mark.period_text,
      }),
    ],
    ["Фабрика", mark.maker_name_ru],
  ];
  if (mark.mark_type) rows.push(["Тип", MARK_TYPES[mark.mark_type]]);
  if (colors.length) rows.push(["Цвет", colors.join(", ")]);
  if (motifs.length) rows.push(["Изображение", motifs.join(", ")]);
  if (mark.inscription_text) rows.push(["Надпись", <span key="i" lang="und">{mark.inscription_text}</span>]);
  if (mark.inscription_translation_ru) rows.push(["Перевод", mark.inscription_translation_ru]);
  if (mark.inscription_translit) rows.push(["Транслитерация", mark.inscription_translit]);
  if (mark.placement_ru) rows.push(["Где ставилась", mark.placement_ru]);
  rows.push(["Датировка", <ConfidenceBadge key="c" level={mark.confidence} />]);

  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map(([term, value]) => (
        <div key={term} className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] gap-3 py-3 text-sm [overflow-wrap:anywhere] sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-4">
          <dt className="text-faint">{term}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
