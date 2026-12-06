// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { CONSENT_KEY, needsConsent, parseConsent, readConsent, writeConsent } from "@/lib/consent";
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

describe("analyticsAllowed", () => {
  it("только на боевом хосте", () => {
    expect(analyticsAllowed("reliqua.ru", "reliqua.ru")).toBe(true);
    expect(analyticsAllowed("reliqua.ru", "antik-abc.vercel.app")).toBe(false);
    expect(analyticsAllowed("localhost:3000", "localhost:3000")).toBe(false);
    expect(analyticsAllowed("127.0.0.1:3000", "127.0.0.1:3000")).toBe(false);
  });
});
