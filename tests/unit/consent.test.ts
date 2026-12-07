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
  // Старый баннер (одна кнопка, «для работы сайта и аналитики») не покрывал Вебвизор и
  // источник перехода в заявке — такое согласие спрашиваем заново.
  it("старое «1» — выбора нет, баннер спросит заново", () => expect(parseConsent("1")).toBeNull());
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
  it("true, пока выбора нет и при старом «1»; false после выбора", () => {
    expect(needsConsent()).toBe(true);
    localStorage.setItem(CONSENT_KEY, "1");
    expect(needsConsent()).toBe(true);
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

  it("не на *.vercel.app: до своего домена аналитики нет, даже на боевом деплое", () => {
    expect(analyticsAllowed("antik-one.vercel.app", "antik-one.vercel.app")).toBe(false);
    expect(analyticsAllowed("antik-one.vercel.app:443", "antik-one.vercel.app:443")).toBe(false);
    expect(analyticsAllowed("localhost", "localhost")).toBe(false);
    expect(analyticsAllowed("vercel.app.reliqua.ru", "vercel.app.reliqua.ru")).toBe(true);
  });
});
