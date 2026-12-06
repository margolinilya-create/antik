// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/"}
/**
 * «Настройки cookie» в подвале: смена и отзыв согласия (152-ФЗ — согласие
 * отзывается в любой момент). Монтируем то же, что storefront-layout: подвал,
 * баннер, атрибуцию и аналитику — и проходим путь посетителя целиком.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, Fragment } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Script — маркер в DOM, чтобы видеть, какие счётчики смонтированы.
vi.mock("next/script", () => ({
  default: (props: { id?: string; src?: string }) =>
    createElement("i", { "data-script": props.id ?? props.src }),
}));
vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; children?: unknown }) =>
    createElement("a", { href: props.href, className: props.className }, props.children as never),
}));
// Подписка тянет server actions (server-only); для проверки подвала она не нужна.
vi.mock("@/components/marketing/Newsletter", () => ({ Newsletter: () => null }));

const KEY = "antik-cookie-consent";
const FT = "reliqua_ft";

let root: Root | null = null;
let host: HTMLDivElement;

/** Свежий документ: модули заново (как после перезагрузки), localStorage и куки — те же. */
async function renderLayout(siteHost = "reliqua.ru") {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "114910294");
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST123");
  const { SiteFooter } = await import("@/components/layout/SiteFooter");
  const { CookieBanner } = await import("@/components/marketing/CookieBanner");
  const { AttributionCapture } = await import("@/components/analytics/AttributionCapture");
  const { Analytics } = await import("@/components/analytics/Analytics");
  const { reachGoal } = await import("@/lib/analytics");
  const onRevoke = vi.fn();
  root = createRoot(host);
  act(() =>
    root!.render(
      createElement(
        Fragment,
        null,
        createElement(SiteFooter),
        createElement(CookieBanner),
        createElement(AttributionCapture, { siteHost }),
        createElement(Analytics, { siteHost, onRevoke }),
      ),
    ),
  );
  return { onRevoke, reachGoal };
}

const scripts = () =>
  [...host.querySelectorAll("[data-script]")].map((n) => n.getAttribute("data-script"));
const button = (name: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent === name);
const banner = () => host.querySelector('[role="region"][aria-label="Настройки cookie"]');
const cookie = () => document.cookie.split("; ").find((c) => c.startsWith(`${FT}=`));
const click = (el: HTMLElement | undefined) => {
  if (!el) throw new Error("кнопка не найдена");
  act(() => el.click());
};
const storageKeys = (s: Storage) => Array.from({ length: s.length }, (_, i) => s.key(i));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = `${FT}=; Path=/; Max-Age=0`;
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  document.cookie = `${FT}=; Path=/; Max-Age=0`;
  delete window.ym;
  delete window.gtag;
  vi.unstubAllEnvs();
});

describe("«Настройки cookie» в подвале", () => {
  it("открывают выбор, не стирая сохранённый: счётчики работают, пока посетитель не выбрал", async () => {
    localStorage.setItem(KEY, "all");
    const { onRevoke } = await renderLayout();
    expect(banner()).toBeNull();
    expect(scripts()).toContain("yandex-metrica");

    const settings = button("Настройки cookie")!;
    settings.focus();
    click(settings);

    expect(banner()).not.toBeNull();
    expect(banner()!.textContent).toContain("Сейчас разрешены все cookie, включая аналитические");
    expect(document.activeElement).toBe(banner()); // фокус ушёл в баннер
    expect(localStorage.getItem(KEY)).toBe("all");
    expect(scripts()).toContain("yandex-metrica");
    expect(onRevoke).not.toHaveBeenCalled();
  });

  it("отзыв «Только необходимые»: кука атрибуции удалена, счётчики сняты, страница перезагружается", async () => {
    localStorage.setItem(KEY, "all");
    document.cookie = `${FT}=first; Path=/`;
    const { onRevoke } = await renderLayout();
    expect(cookie()).toBe(`${FT}=first`);
    expect(scripts()).toContain("ga4");

    const settings = button("Настройки cookie")!;
    settings.focus();
    click(settings);
    click(button("Только необходимые"));

    expect(localStorage.getItem(KEY)).toBe("necessary");
    expect(cookie()).toBeUndefined();
    expect(scripts()).toEqual([]);
    expect(onRevoke).toHaveBeenCalledTimes(1); // загруженный счётчик не выгрузить — перезагрузка
    expect(banner()).toBeNull();
    expect(document.activeElement).toBe(settings); // фокус вернулся к кнопке в подвале
    // Отзыв не заводит новых ключей хранилища.
    expect(storageKeys(localStorage)).toEqual([KEY]);
    expect(storageKeys(sessionStorage)).toEqual([]);
  });

  it("после отзыва: цели не уходят, а следующая загрузка страницы — без счётчиков и куки", async () => {
    localStorage.setItem(KEY, "all");
    const first = await renderLayout();
    click(button("Настройки cookie"));
    click(button("Только необходимые"));

    window.ym = vi.fn(); // счётчик ещё в памяти этой страницы до перезагрузки
    window.gtag = vi.fn();
    first.reachGoal("lead_offer");
    expect(window.ym).not.toHaveBeenCalled();
    expect(window.gtag).not.toHaveBeenCalled();

    act(() => root!.unmount()); // «перезагрузка»
    const second = await renderLayout();
    expect(scripts()).toEqual([]);
    expect(cookie()).toBeUndefined();
    expect(banner()).toBeNull();
    expect(second.onRevoke).not.toHaveBeenCalled();
  });

  it("повторное «Принять все» оставляет всё как было — без перезагрузки", async () => {
    localStorage.setItem(KEY, "all");
    const { onRevoke } = await renderLayout();
    click(button("Настройки cookie"));
    click(button("Принять все"));
    expect(localStorage.getItem(KEY)).toBe("all");
    expect(scripts()).toContain("yandex-metrica");
    expect(banner()).toBeNull();
    expect(onRevoke).not.toHaveBeenCalled();
  });

  it("после «Только необходимые» можно снова разрешить всё", async () => {
    localStorage.setItem(KEY, "necessary");
    const { onRevoke } = await renderLayout();
    expect(scripts()).toEqual([]);
    click(button("Настройки cookie"));
    expect(banner()!.textContent).toContain("Сейчас разрешены только необходимые cookie");
    click(button("Принять все"));
    expect(localStorage.getItem(KEY)).toBe("all");
    expect(scripts()).toContain("yandex-metrica");
    expect(cookie()).toBeDefined(); // first-touch пишется с момента нового согласия
    expect(onRevoke).not.toHaveBeenCalled();
  });

  it("счётчики не загружались (не боевой хост) — отзыв без перезагрузки, кука всё равно удаляется", async () => {
    localStorage.setItem(KEY, "all");
    document.cookie = `${FT}=first; Path=/`;
    const { onRevoke } = await renderLayout("antik-one.vercel.app");
    expect(scripts()).toEqual([]);
    click(button("Настройки cookie"));
    click(button("Только необходимые"));
    expect(cookie()).toBeUndefined();
    expect(onRevoke).not.toHaveBeenCalled();
  });

  it("отзыв в другой вкладке снимает счётчики и в этой", async () => {
    localStorage.setItem(KEY, "all");
    const { onRevoke } = await renderLayout();
    act(() => {
      localStorage.setItem(KEY, "necessary");
      window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: "necessary" }));
    });
    expect(scripts()).toEqual([]);
    expect(onRevoke).toHaveBeenCalledTimes(1);
  });
});
