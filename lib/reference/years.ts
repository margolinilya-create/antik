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
  if (period) return years ? `${period} (${years})` : period;
  if (!years) return "годы не установлены";
  return opts.approximate ? `ок. ${years}` : years;
}

type Span = { min: number; max: number };
type Years = { year_from: number | null; year_to: number | null };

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
  const leftPct = Math.min(((start - span.min) / range) * 100, 99);
  const widthPct = Math.min(Math.max(((end - start) / range) * 100, 1), 100 - leftPct);
  return { leftPct, widthPct, openStart: from == null, openEnd: to == null };
}

export function isActiveInYear(from: number | null, to: number | null, year: number): boolean {
  if (from == null && to == null) return false;
  return (from == null || from <= year) && (to == null || to >= year);
}
