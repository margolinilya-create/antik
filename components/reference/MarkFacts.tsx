import { Info } from "lucide-react";

import { COLORS, MARK_TYPES, MOTIFS, CONFIDENCE } from "@/lib/reference/vocab";
import type { MarkDetail } from "@/lib/reference/types";

/** Таблица фактов марки. Пустые строки не выводятся — никаких «нет данных». */
export function MarkFacts({ mark }: { mark: MarkDetail }) {
  const colors = mark.colors.filter((c) => Object.hasOwn(COLORS, c)).map((c) => COLORS[c].ru);
  const motifs = mark.motifs.filter((m) => Object.hasOwn(MOTIFS, m)).map((m) => MOTIFS[m]);
  const confidence = CONFIDENCE[mark.confidence];
  const rows: [string, React.ReactNode][] = [];
  if (mark.mark_type) rows.push(["Нанесение", MARK_TYPES[mark.mark_type]]);
  if (mark.placement_ru) {
    const [first, ...rest] = mark.placement_ru.split(/(?<=\.)\s+(?=[А-ЯЁA-Z])/u);
    rows.push(["Где искать", rest.length ? (
      <details key="where"><summary>{first} <Info size={15} aria-hidden /></summary>{rest.join(" ")}</details>
    ) : first]);
  }
  if (colors.length) rows.push(["Цвет", <span key="color">
    {colors.length === 1 && <i className="k-swatch" style={{ backgroundColor: COLORS[mark.colors[0]]?.swatch }} />}
    {colors.join(", ")}
  </span>]);
  if (motifs.length && !motifs.every(name => mark.name_ru.toLowerCase().includes(name.toLowerCase()))) rows.push(["Рисунок", motifs.join(", ")]);
  if (mark.inscription_text) rows.push(["Надпись", <span key="i" lang="und">{mark.inscription_text}</span>]);
  if (mark.inscription_translation_ru) rows.push(["Перевод", mark.inscription_translation_ru]);
  if (mark.inscription_translit && mark.inscription_translit.trim() !== mark.inscription_text?.trim()) {
    rows.push(["Транслитерация", mark.inscription_translit]);
  }
  if (rows.length < 2) {
    if (mark.description_ru?.trim()) rows.push(["Признаки", <a key="look" href="#look-title" className="underline">Как выглядит</a>]);
    if (mark.dating_ru?.trim()) rows.push(["Период", <a key="dates" href="#dating-title" className="underline">Как датировать</a>]);
  }
  rows.push(["Достоверность", <details key="c"><summary>{confidence.label} <Info size={15} aria-hidden /></summary>{confidence.hint}
    {mark.sources.length > 0 && <a className="mt-1 block underline" href="#sources-title">Источники ({mark.sources.length})</a>}
  </details>]);

  return (
    <dl className="k-facts">
      {rows.map(([term, value]) => (
        <div key={term} className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] gap-3 py-3 text-sm [overflow-wrap:anywhere] sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-4">
          <dt className="text-faint">{term}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
