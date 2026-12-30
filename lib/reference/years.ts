// Годы марок: подпись интервала и полосы таймлайна. Открытые границы (null) —
// «с 1949», «до 1891», «годы не установлены»; полоса никогда не получает NaN.

const DASH = "–";

export function formatYears(
  from: number | null,
  to: number | null,
  opts: { approximate?: boolean; periodText?: string | null } = {},
): string {
  let years: string | null;
  if (from != null && to != null) years = from === to ? String(from) : `${from}${DASH}${to}`;
  else if (from != null) years = `с ${from}`;
  else if (to != null) years = `до ${to}`;
  else years = null;

  const period = opts.periodText?.trim();
  if (!years) return period || "годы не установлены";
  const label = opts.approximate ? `ок. ${years}` : years;
  return period ? `${period} (${label})` : label;
}

export type Span = { min: number; max: number };
type Years = { year_from: number | null; year_to: number | null };

type FactoryYears = { active_from: number | null; active_to: number | null };

/**
 * Только границы подбора, не датировка оттиска. Синхронно с search_marks (0043).
 * Не отсекаем документированные периоды предшественников и преемников.
 * Если единственная известная дата вне жизни фабрики, сохраняем саму дату.
 */
export function selectionYears({ year_from, year_to }: Years, factory?: FactoryYears): Years {
  if (year_from == null && year_to != null && factory?.active_from != null) {
    return { year_from: Math.min(factory.active_from, year_to), year_to };
  }
  if (year_to == null && year_from != null && factory?.active_to != null) {
    return { year_from, year_to: Math.max(factory.active_to, year_from) };
  }
  return { year_from, year_to };
}

const currentYear = () => new Date().getFullYear();

export function timelineSpan(marks: Years[], now: number = currentYear()): Span | null {
  const values: number[] = [];
  for (const m of marks) {
    if (m.year_from == null && m.year_to == null) continue;
    if (m.year_from != null) values.push(m.year_from);
    values.push(m.year_to ?? now);
  }
  if (values.length === 0) return null;
  return { min: Math.min(...values), max: Math.max(...values) };
}

export function barPosition(
  span: Span,
  from: number | null,
  to: number | null,
  now: number = currentYear(),
): { leftPct: number; widthPct: number; openStart: boolean; openEnd: boolean } {
  const range = Math.max(span.max - span.min, 1);
  const clamp = (y: number) => Math.min(Math.max(y, span.min), span.max);
  const start = clamp(from ?? span.min);
  const end = Math.max(clamp(to ?? now), start);
  const leftPct = ((start - span.min) / range) * 100;
  const widthPct = span.min === span.max ? 100 : ((end - start) / range) * 100;
  return { leftPct, widthPct, openStart: from == null, openEnd: to == null };
}

export function isActiveInYear(from: number | null, to: number | null, year: number): boolean {
  if (from == null && to == null) return false;
  return (from == null || from <= year) && (to == null || to >= year);
}

/** Крайние даты всегда видны. Промежуточные деления — по круглым годам, без тесных подписей. */
export function yearTicks({ min, max }: Span, divisions: number): number[] {
  if (min >= max) return [min];
  const gap = (max - min) / Math.max(1, divisions);
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(gap)));
  const step = [1, 2, 5, 10].map((n) => unit * n).find((n) => n >= gap) ?? unit * 10;
  const ticks = [min];
  // Крайние подписи выровнены внутрь графика. Им нужно место и для половины соседней подписи.
  const inset = divisions <= 4 ? gap : gap * 0.9;
  for (let year = Math.ceil((min + inset) / step) * step; year <= max - inset; year += step) {
    ticks.push(year);
  }
  return [...ticks, max];
}

export function yearPosition({ min, max }: Span, year: number): string {
  return `${((year - min) / Math.max(max - min, 1)) * 100}%`;
}
