// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  CONSENT_KEY,
  needsConsent,
  openConsentSettings,
  parseConsent,
  readConsent,
  writeConsent,
} from "@/lib/consent";
import { analyticsAllowed } from "@/components/analytics/Analytics";

beforeEach(() => localStorage.clear());

describe("parseConsent", () => {
  it("старое «1» — согласие на всё", () => expect(parseConsent("1")).toBe("all"));
  it("новые значения", () => {
    expect(parseConsent("all")).toBe("all");
    expect(parseConsent("necessary")).toBe("necessary");
  });
  it("нет выбора", () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("мусор")).toBeNull();
  });
});

describe("write/readConsent", () => {
  it("сохраняет выбор и шлёт событие", () => {
    let fired = 0;
    window.addEventListener("reliqua:consent", () => fired++);
    writeConsent("necessary");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("necessary");
    expect(readConsent()).toBe("necessary");
    expect(fired).toBe(1);
  });
});

describe("needsConsent (снимок для баннера)", () => {
  it("true, пока выбора нет; false после выбора и при старом «1»", () => {
    expect(needsConsent()).toBe(true);
    localStorage.setItem(CONSENT_KEY, "1");
    expect(needsConsent()).toBe(false);
    localStorage.clear();
    writeConsent("all");
    expect(needsConsent()).toBe(false);
  });
});

describe("openConsentSettings («Настройки cookie» в подвале)", () => {
  // Состояние «настройки открыты» живёт в модуле (общем для файла) — каждый тест закрывает его выбором.
  it("снова показывает выбор, не стирая сохранённый; сигнал — то же событие", () => {
    writeConsent("all");
    let fired = 0;
    const count = () => fired++;
    window.addEventListener("reliqua:consent", count);
    openConsentSettings();
    window.removeEventListener("reliqua:consent", count);
    expect(fired).toBe(1);
    expect(needsConsent()).toBe(true);
    expect(readConsent()).toBe("all");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("all");
    writeConsent("all");
    expect(needsConsent()).toBe(false);
  });

  it("новый выбор закрывает настройки и заменяет согласие; новых ключей в хранилище нет", () => {
    writeConsent("all");
    openConsentSettings();
    writeConsent("necessary");
    expect(needsConsent()).toBe(false);
    expect(readConsent()).toBe("necessary");
    expect(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))).toEqual([
      CONSENT_KEY,
    ]);
    expect(sessionStorage.length).toBe(0);
  });
});

describe("analyticsAllowed", () => {
  it("только на боевом хосте", () => {
    expect(analyticsAllowed("reliqua.ru", "reliqua.ru")).toBe(true);
    expect(analyticsAllowed("reliqua.ru", "antik-abc.vercel.app")).toBe(false);
    expect(analyticsAllowed("localhost:3000", "localhost:3000")).toBe(false);
    expect(analyticsAllowed("127.0.0.1:3000", "127.0.0.1:3000")).toBe(false);
  });
});
