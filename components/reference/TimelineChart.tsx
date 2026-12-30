"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronRight, Minus, Plus } from "lucide-react";
import { useMounted } from "@/lib/hooks/useMounted";
import { isActiveInYear, yearPosition, yearTicks, type Span, type barPosition } from "@/lib/reference/years";
import styles from "./TimelineChart.module.css";

type Row = {
  href: string;
  name: string;
  years: string;
  from: number | null;
  to: number | null;
  image: string | null;
  bar: ReturnType<typeof barPosition>;
};

function Ticks({ span, select }: { span: Span; select: (year: number) => void }) {
  return [4, 8].map((divisions) => (
    <div key={divisions} className={divisions === 4 ? "relative h-9 sm:hidden" : "relative hidden h-9 sm:block"}>
      {yearTicks(span, divisions).map((tick) => (
        <button
          key={tick}
          type="button"
          className="absolute top-0 h-9 min-w-10 cursor-pointer text-xs tabular-nums text-muted hover:text-ink hover:underline"
          style={{
            left: yearPosition(span, tick),
            transform: tick === span.min ? "none" : tick === span.max ? "translateX(-100%)" : "translateX(-50%)",
          }}
          onClick={() => select(tick)}
        >
          {tick}
        </button>
      ))}
    </div>
  ));
}

type Selection = { century?: number; year: number | null; onlyMatches: boolean };
const allYears: Selection = { year: null, onlyMatches: false };

function previousSelection(maker: string, span: Span): Selection {
  const saved = window.history.state?.reliquaTimeline;
  if (saved?.maker === maker && Number.isInteger(saved.century)) return { ...allYears, century: saved.century };
  if (saved?.maker !== maker || !Number.isInteger(saved.year) || saved.year < span.min || saved.year > span.max) {
    return allYears;
  }
  return { year: saved.year, onlyMatches: saved.onlyMatches === true };
}

type Props = { maker: string; rows: Row[]; span: Span; hasUndated: boolean };

export function TimelineChart({ maker, rows, span, hasUndated }: Props) {
  const mounted = useMounted();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const { year, onlyMatches, century } = selection ?? (mounted ? previousSelection(maker, span) : allYears);
  // Запоминаем выбор в текущей записи истории только при переходе из строки.
  // Возврат через «Назад» восстановит фильтр, у прямой ссылки будет полная шкала.
  const remember = () => {
    const state = window.history.state;
    if (year === null && !century && !state?.reliquaTimeline) return;
    const reliquaTimeline = century ? { maker, century } : year === null ? null : { maker, year, onlyMatches };
    window.history.replaceState({ ...state, reliquaTimeline }, "");
  };
  const select = (value: number | null) => {
    setDraft(null);
    setSelection(value === null ? allYears : { year: value, onlyMatches });
  };
  const changeYear = (delta: number) => {
    if (year === null) select(delta < 0 ? span.max : span.min);
    else select(Math.min(span.max, Math.max(span.min, year + delta)));
  };
  // XVIII век — 1701–1800. Границы интервала включительны.
  const overlaps = (row: Row, end: number) => (row.from ?? span.min) <= end && (row.to ?? span.max) > end - 100;
  const centuries = ["XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]
    .map((label, i) => ({ label, end: (15 + i) * 100 }))
    .filter(c => rows.some(row => overlaps(row, c.end)));
  const matches = (row: Row) => century ? overlaps(row, century) : year === null || isActiveInYear(row.from, row.to, year);
  const count = rows.filter(matches).length;
  const ticks = yearTicks(span, 8);
  const invalid = draft !== null && draft.length === 4 && (+draft < span.min || +draft > span.max);
  const multiple = span.min !== span.max;

  return (
    <figure aria-label="Хронология марок">
      <figcaption className="k-centuries">
        <div>
          <button type="button" onClick={() => select(null)} aria-pressed={!century && year === null}>Все годы</button>
          {centuries.length > 1 && centuries.map(c => (
            <button type="button" key={c.end} aria-pressed={century === c.end}
              onClick={() => { setDraft(null); setSelection({ ...allYears, century: c.end }); }}>
              {c.label} век
            </button>
          ))}
        </div>
        <span role="status" className="text-sm tabular-nums text-muted">
          {year === null ? 'Клейм ' + count : `${year} год · ${count} из ${rows.length}`}
        </span>
      </figcaption>
      {multiple && (
        <div className={styles.controls}>
          <div className="min-w-0">
            <div className="flex items-center gap-x-3">
              <div className="inline-flex items-center border border-line bg-bg">
                <button type="button" aria-label="На год раньше" disabled={year === span.min}
                  onClick={() => changeYear(-1)} className={styles.step}><Minus size={16} /></button>
                <input
                  aria-label="Введите год"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Год"
                  value={draft ?? year ?? ""}
                  aria-invalid={invalid}
                  onChange={(event) => {
                    const value = event.target.value.replace(/[^0-9]/g, "");
                    if (!value) select(null);
                    else if (+value >= span.min && +value <= span.max) select(+value);
                    else setDraft(value);
                  }}
                  onFocus={(event) => event.target.select()}
                  onBlur={() => setDraft(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
                    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                      event.preventDefault();
                      changeYear(event.key === "ArrowUp" ? 1 : -1);
                    }
                  }}
                  className="h-11 w-16 border-x border-line text-center text-base font-semibold tabular-nums placeholder:font-normal placeholder:text-muted"
                />
                <button type="button" aria-label="На год позже" disabled={year === span.max}
                  onClick={() => changeYear(1)} className={styles.step}><Plus size={16} /></button>
              </div>
            </div>
            <div className="flex min-h-9 items-center text-xs text-muted">
              {invalid ? (
                <span role="alert">Укажите год от {span.min} до {span.max}</span>
              ) : year === null ? (
                "Выберите год для проверки"
              ) : count === 0 && !onlyMatches ? (
                "За этот год клейм в справочнике нет"
              ) : (
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={onlyMatches} onChange={(e) => setSelection({ year, onlyMatches: e.target.checked })}
                    className="size-4 accent-accent" />
                  Только совпадения ({count})
                </label>
              )}
            </div>
          </div>
          <div className="min-w-0">
            <Ticks span={span} select={select} />
            <div className="relative flex h-11 items-center">
              <span className="absolute inset-x-0 h-px bg-accent-soft" aria-hidden>
                {ticks.map((tick) => <span key={tick} className="absolute -top-1 h-2 w-px bg-accent-soft" style={{ left: yearPosition(span, tick) }} />)}
              </span>
              <input
                type="range"
                className={styles.slider}
                aria-label="Год на шкале клейм"
                aria-valuetext={year === null ? "Все годы" : String(year)}
                min={span.min}
                max={span.max}
                step={1}
                value={year ?? span.min}
                onChange={(e) => select(e.target.valueAsNumber)}
                onClick={(e) => select(e.currentTarget.valueAsNumber)}
              />
            </div>
          </div>
        </div>
      )}
      <ol className="divide-y divide-line/70 border-y border-line">
        {rows.map((row) => {
          const active = matches(row);
          const { openStart, openEnd, leftPct, widthPct } = row.bar;
          const selected = year !== null && active;
          return (
            <li key={row.href} hidden={!!(century || onlyMatches) && !active}>
              <Link href={row.href} prefetch={false} onNavigate={remember} className={styles.row} data-match={selected || undefined}>
                <span className="flex min-w-0 items-center gap-3">
                  {row.image && (
                    <Image src={row.image} alt="" width={80} height={80} sizes="80px" className="size-[72px] sm:size-20 shrink-0 bg-white object-contain" />
                  )}
                  <span className="min-w-0 flex-1 text-sm leading-5 [overflow-wrap:anywhere]">
                    <span className="mb-0.5 flex items-center gap-2 text-sm font-semibold tabular-nums text-accent">
                      {row.years}
                      {selected && <><Check size={16} /><span className="sr-only">Включает {year} год</span></>}
                    </span>
                    <span className="k-display text-lg sm:text-[22px]">{row.name}</span>
                  </span>
                  <ChevronRight className="shrink-0 text-muted" size={16} />
                </span>
                {multiple && (
                  <span className={styles.track} aria-hidden="true">
                    {ticks.map((tick) => <span key={tick} className={styles.gridLine} style={{ left: yearPosition(span, tick) }} />)}
                    <span className="relative block h-2.5 w-full">
                      <span
                        className={widthPct === 0 ? styles.point : styles.bar}
                        style={{
                          left: `${leftPct}%`,
                          width: widthPct === 0 ? undefined : `${widthPct}%`,
                          background: `linear-gradient(to right, ${openStart ? "transparent" : "currentColor"}, currentColor, ${openEnd ? "transparent" : "currentColor"})`,
                          color: !active ? "var(--color-line)" : selected ? "var(--color-accent)" : "var(--color-accent-soft)",
                        }}
                      />
                    </span>
                    {year !== null && <span className={styles.marker} style={{ left: yearPosition(span, year) }} />}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
      {onlyMatches && count === 0 && (
        <p className="pt-4 text-sm">За этот год клейм в справочнике нет. Выберите другой год или снимите фильтр.</p>
      )}
      <p className="py-4 text-xs leading-5 text-muted">
        Нажмите на строку, чтобы открыть клеймо. {rows.some((row) => row.years.startsWith("ок.")) && "«Ок.» означает приблизительную датировку. "}
        {hasUndated && "Клейма без установленных лет показаны ниже, вне шкалы."}
      </p>
    </figure>
  );
}
