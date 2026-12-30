import { describe, it, expect } from "vitest";
import { barPosition, formatYears, isActiveInYear, selectionYears, timelineSpan, yearPosition, yearTicks } from "@/lib/reference/years";

describe("formatYears", () => {
  it("закрытый и открытые интервалы", () => {
    expect(formatYears(1889, 1917)).toBe("1889–1917");
    expect(formatYears(1949, null)).toBe("с 1949");
    expect(formatYears(null, 1891)).toBe("до 1891");
    expect(formatYears(null, null)).toBe("годы не установлены");
    expect(formatYears(1900, 1900)).toBe("1900");
  });

  it("приблизительно и словесный период", () => {
    expect(formatYears(1890, 1900, { approximate: true })).toBe("ок. 1890–1900");
    expect(formatYears(1890, 1900, { periodText: "конец XIX века" })).toBe(
      "конец XIX века (1890–1900)",
    );
    expect(formatYears(null, null, { periodText: "XVIII век" })).toBe("XVIII век");
    expect(formatYears(1890, 1900, { approximate: true, periodText: "конец XIX века" }))
      .toBe("конец XIX века (ок. 1890–1900)");
  });
});

describe("timelineSpan", () => {
  it("пусто и без лет — null", () => {
    expect(timelineSpan([])).toBeNull();
    expect(timelineSpan([{ year_from: null, year_to: null }])).toBeNull();
  });

  it("открытый конец тянется до текущего года", () => {
    expect(timelineSpan([{ year_from: 1890, year_to: null }], 2026)).toEqual({
      min: 1890,
      max: 2026,
    });
  });
});

describe("шкала хронологии", () => {
  it("даты Кузнецова сохраняют границы, на телефоне делений меньше", () => {
    const span = { min: 1864, max: 1917 };
    expect(yearTicks(span, 8)).toEqual([1864, 1870, 1880, 1890, 1900, 1910, 1917]);
    expect(yearTicks(span, 4)).toEqual([1864, 1880, 1900, 1917]);
    expect(yearPosition(span, 1917)).toBe("100%");
  });
  it("не дублирует крайние годы и не создаёт дробных лет", () => {
    expect(yearTicks({ min: 1900, max: 1901 }, 8)).toEqual([1900, 1901]);
    expect(yearTicks({ min: 1900, max: 1900 }, 4)).toEqual([1900]);
    expect(yearPosition({ min: 1900, max: 1900 }, 1900)).toBe("0%");
  });
});

describe("barPosition", () => {
  const span = { min: 1800, max: 2000 };

  it("закрытый интервал — проценты", () => {
    expect(barPosition(span, 1900, 1950)).toEqual({
      leftPct: 50,
      widthPct: 25,
      openStart: false,
      openEnd: false,
    });
  });

  it("открытое начало — от левого края", () => {
    const p = barPosition(span, null, 1850);
    expect(p.openStart).toBe(true);
    expect(p.leftPct).toBe(0);
    expect(p.widthPct).toBe(25);
  });

  it("открытый конец — до текущего года", () => {
    const p = barPosition(span, 1950, null, 2000);
    expect(p.openEnd).toBe(true);
    expect(p.leftPct + p.widthPct).toBe(100);
  });

  it("нулевой интервал — конечная видимая ширина", () => {
    const p = barPosition({ min: 1900, max: 1900 }, 1900, 1900);
    expect(Number.isFinite(p.leftPct)).toBe(true);
    expect(Number.isFinite(p.widthPct)).toBe(true);
    expect(p.widthPct).toBeGreaterThanOrEqual(1);
  });

  it("отдельный год — точка в нужном месте, включая последний год", () => {
    expect(barPosition(span, 1900, 1900)).toMatchObject({ leftPct: 50, widthPct: 0 });
    expect(barPosition(span, 2000, 2000)).toMatchObject({ leftPct: 100, widthPct: 0 });
  });
});

describe("isActiveInYear", () => {
  it("проверяет год", () => {
    expect(isActiveInYear(1889, 1917, 1900)).toBe(true);
    expect(isActiveInYear(1949, null, 2000)).toBe(true);
    expect(isActiveInYear(null, 1891, 1850)).toBe(true);
    expect(isActiveInYear(null, null, 1900)).toBe(false);
    expect(isActiveInYear(1889, 1917, 1920)).toBe(false);
  });
});

describe("selectionYears", () => {
  const factory = { active_from: 1802, active_to: 2010 };
  it("ограничивает только отсутствующий край и не создаёт даты из пустого периода", () => {
    expect(selectionYears({ year_from: null, year_to: 1894 }, factory)).toEqual({ year_from: 1802, year_to: 1894 });
    expect(selectionYears({ year_from: 1894, year_to: null }, factory)).toEqual({ year_from: 1894, year_to: 2010 });
    for (const dates of [
      { year_from: null, year_to: null },
      { year_from: 1751, year_to: 1757 },
      { year_from: 2012, year_to: 2020 },
    ]) expect(selectionYears(dates, factory)).toEqual(dates);
  });
  it("не переворачивает период и не подменяет неизвестный год закрытия", () => {
    expect(selectionYears({ year_from: null, year_to: 1757 }, factory)).toEqual({ year_from: 1757, year_to: 1757 });
    expect(selectionYears({ year_from: 2012, year_to: null }, factory)).toEqual({ year_from: 2012, year_to: 2012 });
    const dates = { year_from: 1962, year_to: null };
    expect(selectionYears(dates, { ...factory, active_to: null })).toEqual(dates);
  });
});
