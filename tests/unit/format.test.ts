import { describe, it, expect } from "vitest";
import {
  formatPrice,
  formatDimensions,
  formatWeight,
  formatDating,
  formatItemCount,
  formatDateMsk,
  formatDateTimeMsk,
  conditionLabel,
  statusLabel,
} from "@/lib/format";

describe("formatPrice", () => {
  it("formats RUB with the ruble sign and the amount", () => {
    const s = formatPrice(85000, "RUB");
    expect(s).toContain("₽");
    expect(s.replace(/\s/g, "")).toContain("85000");
  });

  it("returns 'Цена по запросу' when on request", () => {
    expect(formatPrice(24000, "RUB", true)).toBe("Цена по запросу");
  });

  it("returns 'Цена по запросу' when price is null", () => {
    expect(formatPrice(null, "RUB")).toBe("Цена по запросу");
  });

  it("supports other currencies", () => {
    expect(formatPrice(100, "USD")).toContain("$");
    expect(formatPrice(100, "EUR")).toContain("€");
  });
});

describe("formatDimensions", () => {
  it("converts mm to cm without letter prefixes", () => {
    const s = formatDimensions({ height_mm: 450, width_mm: 200 });
    expect(s).toBe("20 × 45 см");
  });

  it("orders as длина × ширина × высота × глубина", () => {
    const s = formatDimensions({
      length_mm: 1200,
      width_mm: 600,
      height_mm: 750,
      depth_mm: 400,
    });
    expect(s).toBe("120 × 60 × 75 × 40 см");
  });

  it("returns null when no dimensions given", () => {
    expect(formatDimensions({})).toBeNull();
  });

  it("handles diameter", () => {
    expect(formatDimensions({ diameter_mm: 340 })).toContain("⌀ 34");
  });
});

describe("formatDating", () => {
  it("prefers the explicit year over the era", () => {
    expect(
      formatDating({ year_made_text: "около 1890", era: { name_ru: "Российская империя" } }),
    ).toBe("около 1890");
  });

  it("falls back to the era when no year is set", () => {
    expect(formatDating({ year_made_text: null, era: { name_ru: "Модерн" } })).toBe("Модерн");
  });

  it("returns null when neither is known", () => {
    expect(formatDating({ year_made_text: "  ", era: null })).toBeNull();
  });
});

describe("labels", () => {
  it("maps conditions and statuses to Russian", () => {
    expect(conditionLabel.mint).toBe("Идеальное");
    expect(conditionLabel.restored).toBe("Реставрировано");
    expect(statusLabel.in_stock).toBe("В наличии");
    expect(statusLabel.sold).toBe("Продано");
    expect(statusLabel.reserved).toBe("В резерве");
  });
});

describe("formatWeight", () => {
  it.each([
    [850, "850 г"],
    [999, "999 г"],
    [1000, "1 кг"],
    [1234, "1,234 кг"],
    [2000, "2 кг"],
    [12500, "12,5 кг"],
  ])("%i г → %s", (g, expected) => {
    expect(formatWeight(g)).toBe(expected);
  });

  it("нет веса — null", () => {
    expect(formatWeight(null)).toBeNull();
    expect(formatWeight(undefined)).toBeNull();
    expect(formatWeight(0)).toBeNull();
  });
});

describe("formatItemCount", () => {
  it.each([
    [0, "0 предметов"],
    [1, "1 предмет"],
    [2, "2 предмета"],
    [4, "4 предмета"],
    [5, "5 предметов"],
    [11, "11 предметов"],
    [21, "21 предмет"],
    [22, "22 предмета"],
    [112, "112 предметов"],
  ])("%i → %s", (n, expected) => {
    expect(formatItemCount(n)).toBe(expected);
  });
});

describe("дата и время по Москве", () => {
  it("22:30 UTC — уже следующий день в Москве", () => {
    expect(formatDateMsk("2026-12-06T22:30:00Z")).toBe("07.12.2026");
    expect(formatDateTimeMsk("2026-12-06T22:30:00Z")).toBe("07.12.2026, 01:30:00");
  });
});
