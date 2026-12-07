// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/"}
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { act } from "react";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/script", () => ({
  default: (props: { id?: string; src?: string }) =>
    createElement("i", { "data-script": props.id ?? props.src }),
}));
vi.mock("next/link", () => ({
  default: (props: { href: string; children?: unknown }) =>
    createElement("a", { href: props.href }, props.children as never),
}));

let root: Root | null = null;
let host: HTMLDivElement;

async function load() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "114910294");
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST123");
  const { Analytics } = await import("@/components/analytics/Analytics");
  const consent = await import("@/lib/consent");
  const { CookieBanner } = await import("@/components/marketing/CookieBanner");
  return { Analytics, CookieBanner, ...consent };
}

function mount(el: ReactElement) {
  root = createRoot(host);
  act(() => root!.render(el));
}
const scripts = () =>
  [...host.querySelectorAll("[data-script]")].map((n) => n.getAttribute("data-script"));

beforeEach(() => {
  localStorage.clear();
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  vi.unstubAllEnvs();
});

describe("<Analytics> — шлюз согласия", () => {
  it("нет выбора — ничего", async () => {
    const { Analytics } = await load();
    mount(createElement(Analytics, { siteHost: "reliqua.ru" }));
    expect(scripts()).toEqual([]);
  });

  it("«necessary» — ничего", async () => {
    const { Analytics } = await load();
    localStorage.setItem("antik-cookie-consent", "necessary");
    mount(createElement(Analytics, { siteHost: "reliqua.ru" }));
    expect(scripts()).toEqual([]);
  });

  it("старое «1» — ничего, пока посетитель не выберет заново", async () => {
    const { Analytics } = await load();
    localStorage.setItem("antik-cookie-consent", "1");
    mount(createElement(Analytics, { siteHost: "reliqua.ru" }));
    expect(scripts()).toEqual([]);
  });

  it("«all» на *.vercel.app — ничего (аналитика только на своём домене)", async () => {
    const { Analytics } = await load();
    localStorage.setItem("antik-cookie-consent", "all");
    // Хост сайта на Vercel до привязки домена = VERCEL_PROJECT_PRODUCTION_URL.
    Object.defineProperty(window, "location", { value: new URL("https://antik-one.vercel.app/"), configurable: true });
    try {
      mount(createElement(Analytics, { siteHost: "antik-one.vercel.app" }));
      expect(scripts()).toEqual([]);
    } finally {
      Object.defineProperty(window, "location", { value: new URL("https://reliqua.ru/"), configurable: true });
    }
  });

  it("«all» — Метрика и GA", async () => {
    const { Analytics } = await load();
    localStorage.setItem("antik-cookie-consent", "all");
    mount(createElement(Analytics, { siteHost: "reliqua.ru" }));
    expect(scripts()).toContain("yandex-metrica");
    expect(scripts()).toContain("ga4");
  });

  it("«all», но выключатель NEXT_PUBLIC_ANALYTICS_OFF=1 — ничего, и источник перехода не пишется", async () => {
    const { Analytics } = await load();
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_OFF", "1");
    const { AttributionCapture } = await import("@/components/analytics/AttributionCapture");
    localStorage.setItem("antik-cookie-consent", "all");
    mount(
      createElement("div", null,
        createElement(Analytics, { siteHost: "reliqua.ru" }),
        createElement(AttributionCapture, { siteHost: "reliqua.ru" })),
    );
    expect(scripts()).toEqual([]);
    expect(document.cookie).not.toContain("reliqua_ft=");
  });

  it("«all», но хост не боевой — ничего", async () => {
    const { Analytics } = await load();
    localStorage.setItem("antik-cookie-consent", "all");
    mount(createElement(Analytics, { siteHost: "antik-one.vercel.app" }));
    expect(scripts()).toEqual([]);
  });

  it("выбор во время сессии включает счётчики", async () => {
    const { Analytics, writeConsent } = await load();
    mount(createElement(Analytics, { siteHost: "reliqua.ru" }));
    expect(scripts()).toEqual([]);
    act(() => writeConsent("all"));
    expect(scripts()).toContain("yandex-metrica");
  });
});

describe("<CookieBanner>", () => {
  it("на сервере без выбора баннера нет", async () => {
    const { CookieBanner } = await load();
    expect(renderToString(createElement(CookieBanner))).not.toContain("Принять все");
  });

  it("старое «1» — баннер спрашивает заново", async () => {
    localStorage.setItem("antik-cookie-consent", "1");
    const { CookieBanner } = await load();
    mount(createElement(CookieBanner));
    expect(host.textContent).toContain("Принять все");
  });

  it("называет всё, что включает «Принять все»: Метрику с Вебвизором, GA и источник перехода", async () => {
    const { CookieBanner } = await load();
    mount(createElement(CookieBanner));
    const text = host.textContent ?? "";
    expect(text).toContain("Яндекс Метрика");
    expect(text).toContain("с записью действий на странице (Вебвизор), Google Analytics и источник перехода");
    expect(text).toContain("Google Analytics");
    expect(text).toContain("источник перехода");
    const region = host.querySelector('[role="region"]');
    expect(region?.getAttribute("aria-label")).toBe("Настройки cookie");
  });

  it("без NEXT_PUBLIC_GA_ID Google Analytics не упоминается", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "");
    const { CookieBanner } = await import("@/components/marketing/CookieBanner");
    mount(createElement(CookieBanner));
    expect(host.textContent).toContain("Вебвизор");
    expect(host.textContent).not.toContain("Google Analytics");
  });

  it("на клиенте без выбора — две кнопки; «Только необходимые» сохраняет и скрывает", async () => {
    const { CookieBanner } = await load();
    mount(createElement(CookieBanner));
    const btn = (t: string) =>
      [...host.querySelectorAll("button")].find((b) => b.textContent === t);
    expect(btn("Принять все")).toBeTruthy();
    act(() => btn("Только необходимые")!.click());
    expect(localStorage.getItem("antik-cookie-consent")).toBe("necessary");
    expect(host.querySelector("button")).toBeNull();
  });
});
