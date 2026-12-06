// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/"}
/**
 * «Настройки cookie» в подвале: смена и отзыв согласия (152-ФЗ — согласие
 * отзывается в любой момент). Монтируем то же, что storefront-layout: подвал,
 * баннер, аналитику и атрибуцию — и проходим путь посетителя целиком.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, Fragment } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";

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
// Перезагрузку документа jsdom не выполнит — считаем вызовы.
const reloadPage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/reload", () => ({ reloadPage }));

const KEY = "antik-cookie-consent";
const FT = "reliqua_ft";

let root: Root | null = null;
let host: HTMLDivElement;

/** Свежий документ: модули заново (как после перезагрузки), localStorage и куки — те же. */
async function loadLayout(siteHost = "reliqua.ru") {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "114910294");
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST123");
  const { SiteFooter } = await import("@/components/layout/SiteFooter");
  const { CookieBanner } = await import("@/components/marketing/CookieBanner");
  const { Analytics } = await import("@/components/analytics/Analytics");
  const { AttributionCapture } = await import("@/components/analytics/AttributionCapture");
  const { reachGoal } = await import("@/lib/analytics");
  // Порядок — как в app/(storefront)/layout.tsx.
  const tree = createElement(
    Fragment,
    null,
    createElement(SiteFooter),
    createElement(CookieBanner),
    createElement(Analytics, { siteHost }),
    createElement(AttributionCapture, { siteHost }),
  );
  return { tree, reachGoal };
}

async function renderLayout(siteHost = "reliqua.ru") {
  const { tree, reachGoal } = await loadLayout(siteHost);
  root = createRoot(host);
  act(() => root!.render(tree));
  return { reachGoal };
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
const analyticsCookies = () =>
  document.cookie.split("; ").filter((c) => /^(_ym|_ga|_gid)/.test(c));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = `${FT}=; Path=/; Max-Age=0`;
  reloadPage.mockClear();
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  document.cookie = `${FT}=; Path=/; Max-Age=0`;
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0];
    for (const d of ["", "; Domain=reliqua.ru"]) document.cookie = `${name}=; Path=/; Max-Age=0${d}`;
  }
  delete window.ym;
  delete window.gtag;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("«Настройки cookie» в подвале", () => {
  it("открывают выбор, не стирая сохранённый: счётчики работают, пока посетитель не выбрал", async () => {
    localStorage.setItem(KEY, "all");
    await renderLayout();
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
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("повторное нажатие при открытом баннере снова переводит фокус в баннер", async () => {
    localStorage.setItem(KEY, "all");
    await renderLayout();
    const settings = button("Настройки cookie")!;
    settings.focus();
    click(settings);
    expect(document.activeElement).toBe(banner());

    // Shift+Tab из баннера — снова на кнопку в подвале, а её закрывает фиксированный баннер.
    settings.focus();
    click(settings);
    expect(document.activeElement).toBe(banner());

    click(button("Только необходимые"));
    expect(document.activeElement).toBe(settings);
  });

  it("отзыв «Только необходимые»: кука атрибуции удалена, счётчики сняты, страница перезагружается", async () => {
    localStorage.setItem(KEY, "all");
    document.cookie = `${FT}=first; Path=/`;
    await renderLayout();
    expect(cookie()).toBe(`${FT}=first`);
    expect(scripts()).toContain("ga4");

    const settings = button("Настройки cookie")!;
    settings.focus();
    click(settings);
    click(button("Только необходимые"));

    expect(localStorage.getItem(KEY)).toBe("necessary");
    expect(cookie()).toBeUndefined();
    expect(scripts()).toEqual([]);
    expect(reloadPage).toHaveBeenCalledTimes(1); // загруженный счётчик не выгрузить — перезагрузка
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
    expect(reloadPage).toHaveBeenCalledTimes(1);

    window.ym = vi.fn(); // счётчик ещё в памяти этой страницы до перезагрузки
    window.gtag = vi.fn();
    first.reachGoal("lead_offer");
    expect(window.ym).not.toHaveBeenCalled();
    expect(window.gtag).not.toHaveBeenCalled();

    act(() => root!.unmount()); // «перезагрузка»
    await renderLayout();
    expect(scripts()).toEqual([]);
    expect(cookie()).toBeUndefined();
    expect(banner()).toBeNull();
    expect(reloadPage).toHaveBeenCalledTimes(1); // новый документ себя не перезагружает
  });

  it("счётчики живут в документе: отзыв, пока Analytics не на странице, — после возврата тоже перезагрузка", async () => {
    localStorage.setItem(KEY, "all");
    await renderLayout();
    expect(scripts()).toContain("yandex-metrica");

    // Ушли со страниц витрины в том же документе (корневая 404, админка): layout размонтирован.
    act(() => root!.unmount());
    localStorage.setItem(KEY, "necessary"); // отзыв в другой вкладке, пока Analytics нет на странице

    // Тот же модуль — тот же документ, где счётчики уже загружены.
    const { Analytics } = await import("@/components/analytics/Analytics");
    root = createRoot(host);
    act(() => root!.render(createElement(Analytics, { siteHost: "reliqua.ru" })));
    expect(scripts()).toEqual([]);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("гидратация с сохранённым «Принять все»: без расхождений и без перезагрузки, счётчики — уже на клиенте", async () => {
    localStorage.setItem(KEY, "all");
    const { tree } = await loadLayout();
    host.innerHTML = renderToString(tree); // как отдаёт сервер
    expect(scripts()).toEqual([]);
    expect(banner()).toBeNull();

    const consoleError = vi.spyOn(console, "error");
    const recoverable: unknown[] = [];
    act(() => {
      root = hydrateRoot(host, tree, { onRecoverableError: (e) => recoverable.push(e) });
    });
    expect(recoverable).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
    expect(scripts()).toContain("yandex-metrica");
    expect(banner()).toBeNull();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("повторное «Принять все» оставляет всё как было — без перезагрузки", async () => {
    localStorage.setItem(KEY, "all");
    await renderLayout();
    click(button("Настройки cookie"));
    click(button("Принять все"));
    expect(localStorage.getItem(KEY)).toBe("all");
    expect(scripts()).toContain("yandex-metrica");
    expect(banner()).toBeNull();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("после «Только необходимые» можно снова разрешить всё", async () => {
    localStorage.setItem(KEY, "necessary");
    await renderLayout();
    expect(scripts()).toEqual([]);
    click(button("Настройки cookie"));
    expect(banner()!.textContent).toContain("Сейчас разрешены только необходимые cookie");
    click(button("Принять все"));
    expect(localStorage.getItem(KEY)).toBe("all");
    expect(scripts()).toContain("yandex-metrica");
    expect(cookie()).toBeDefined(); // first-touch пишется с момента нового согласия
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("счётчики не загружались (не боевой хост) — отзыв без перезагрузки, кука всё равно удаляется", async () => {
    localStorage.setItem(KEY, "all");
    document.cookie = `${FT}=first; Path=/`;
    await renderLayout("antik-one.vercel.app");
    expect(scripts()).toEqual([]);
    click(button("Настройки cookie"));
    click(button("Только необходимые"));
    expect(cookie()).toBeUndefined();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("отзыв удаляет куки и ключи хранилища Метрики и GA, чужие куки не трогает", async () => {
    localStorage.setItem(KEY, "all");
    document.cookie = "_ym_uid=1700000000; Path=/; Domain=reliqua.ru";
    document.cookie = "_ym_d=1700000000; Path=/";
    document.cookie = "_ga=GA1.1.1.1; Path=/; Domain=reliqua.ru";
    document.cookie = "_ga_TEST123=GS1.1; Path=/; Domain=reliqua.ru";
    document.cookie = "_gid=GA1.1.2; Path=/";
    document.cookie = "other=keep; Path=/";
    localStorage.setItem("_ym_uid", "1700000000");
    localStorage.setItem("_ym114910294_lsid", "1");
    await renderLayout();
    expect(analyticsCookies()).toHaveLength(5);

    click(button("Настройки cookie"));
    click(button("Только необходимые"));
    expect(analyticsCookies()).toEqual([]);
    expect(document.cookie).toContain("other=keep");
    expect(storageKeys(localStorage)).toEqual([KEY]);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("сохранённое «Только необходимые»: оставшиеся куки счётчиков удаляются при загрузке", async () => {
    localStorage.setItem(KEY, "necessary");
    document.cookie = "_ym_uid=1700000000; Path=/; Domain=reliqua.ru";
    document.cookie = "_ga=GA1.1.1.1; Path=/";
    await renderLayout();
    expect(analyticsCookies()).toEqual([]);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("отзыв в другой вкладке снимает счётчики и в этой", async () => {
    localStorage.setItem(KEY, "all");
    await renderLayout();
    act(() => {
      localStorage.setItem(KEY, "necessary");
      window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: "necessary" }));
    });
    expect(scripts()).toEqual([]);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });
});
