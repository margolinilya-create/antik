// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/"}
/**
 * «Настройки cookie» в подвале: смена и отзыв согласия (152-ФЗ — согласие
 * отзывается в любой момент). Монтируем то же, что storefront-layout: подвал,
 * баннер, аналитику и атрибуцию — и проходим путь посетителя целиком. После
 * отзыва в браузере не должно остаться идентификаторов Метрики и GA.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, Fragment } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** JSDOM окружения Vitest (`global.jsdom`): адрес страницы и банк кук. */
declare const jsdom: {
  reconfigure(settings: { url: string }): void;
  cookieJar: { removeAllCookiesSync(): void };
};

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
const sorted = <T,>(xs: T[]) => [...xs].sort();
const cookieNames = () =>
  document.cookie
    .split("; ")
    .filter(Boolean)
    .map((c) => c.split("=")[0]);

/**
 * Идентификаторы, которые оставляют счётчики: куки на зарегистрированном домене
 * (`Domain=.reliqua.ru` — и для www тоже), бывает и host-only; ключи Метрики в
 * localStorage. GA — `_ga`, `_ga_<ID>`, `_gid`, `_gat*` и рекламная `_gcl_au` того же gtag.js.
 */
const COUNTER_COOKIES = [
  "_ym_uid=1765000000123456789",
  "_ym_d=1765000000",
  "_ym_isad=2",
  "_ym_visorc=w",
  "_ga=GA1.1.123456789.1765000000",
  "_ga_TEST123=GS2.1.s1765000000$o1",
  "_gid=GA1.1.987654321.1765000000",
  "_gat_UA-1-1=1",
  "_gcl_au=1.1.123456789.1765000000",
];
const COUNTER_COOKIE_NAMES = COUNTER_COOKIES.map((c) => c.split("=")[0]);
const COUNTER_KEYS = ["_ym_uid", "_ym114910294_lsid", "_ym_retryReqs"];

function plantCounterIds() {
  for (const c of COUNTER_COOKIES) document.cookie = `${c}; Path=/; Domain=.reliqua.ru`;
  document.cookie = "_ym_visorc=b; Path=/"; // host-only вариант той же куки
  for (const k of COUNTER_KEYS) localStorage.setItem(k, "1");
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = `${FT}=; Path=/; Max-Age=0`;
  reloadPage.mockReset(); // и подменённую реализацию, если тест упал до перезагрузки
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  document.cookie = `${FT}=; Path=/; Max-Age=0`;
  jsdom.reconfigure({ url: "https://reliqua.ru/" }); // тест мог уйти на www
  jsdom.cookieJar.removeAllCookiesSync(); // и доменные куки, и host-only любого хоста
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

describe("Отзыв согласия стирает идентификаторы Метрики и GA", () => {
  /** Как загружается страница на самом деле: серверный HTML, затем гидратация. */
  async function hydrateLayout(siteHost?: string) {
    const { tree } = await loadLayout(siteHost);
    host.innerHTML = renderToString(tree);
    act(() => {
      root = hydrateRoot(host, tree);
    });
  }

  it("«Только необходимые»: куки (и с Domain=.reliqua.ru) и ключи _ym* стёрты ещё до перезагрузки", async () => {
    localStorage.setItem(KEY, "all");
    plantCounterIds();
    await renderLayout();
    expect(cookieNames()).toEqual(expect.arrayContaining(["_ym_uid", "_ga", "_ga_TEST123"]));
    let atReload: { cookies: string[]; keys: (string | null)[] } | undefined;
    reloadPage.mockImplementationOnce(() => {
      atReload = { cookies: cookieNames(), keys: storageKeys(localStorage) };
    });

    click(button("Настройки cookie"));
    click(button("Только необходимые"));

    expect(reloadPage).toHaveBeenCalledTimes(1);
    expect(atReload!.cookies.filter((n) => COUNTER_COOKIE_NAMES.includes(n))).toEqual([]);
    expect(atReload!.keys).toEqual([KEY]);
    expect(cookieNames()).toEqual([]); // и кука атрибуции — её снимает AttributionCapture
    // Ключ согласия на месте, ключей _ym* нет, новых ключей не появилось.
    expect(storageKeys(localStorage)).toEqual([KEY]);
    expect(storageKeys(sessionStorage)).toEqual([]);
  });

  it("на www.reliqua.ru стирает и куки с Domain=.reliqua.ru, и host-only", async () => {
    // На apex jsdom снимает доменную куку и удалением без Domain, на www — только с
    // Domain=reliqua.ru: здесь видно, что удаление совпадает по домену.
    jsdom.reconfigure({ url: "https://www.reliqua.ru/" });
    localStorage.setItem(KEY, "all");
    plantCounterIds();
    await renderLayout("www.reliqua.ru");
    expect(scripts()).toContain("yandex-metrica");
    expect(cookieNames().filter((n) => n === "_ym_visorc")).toHaveLength(2); // доменная и host-only

    click(button("Настройки cookie"));
    click(button("Только необходимые"));

    expect(cookieNames()).toEqual([]);
    expect(storageKeys(localStorage)).toEqual([KEY]);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("clearAnalyticsCookies стирает и host-only куки", async () => {
    // jsdom хранит host-only и Domain=<тот же хост> как одну куку; у localhost вариантов
    // с Domain нет вовсе — кука уйдёт, только если удаление без Domain тоже есть.
    jsdom.reconfigure({ url: "http://localhost:3000/" });
    document.cookie = "_ym_uid=1765000000123456789; Path=/";
    document.cookie = "_ga=GA1.1.123456789.1765000000; Path=/";
    const { clearAnalyticsCookies } = await import("@/lib/analytics-cookies");
    clearAnalyticsCookies();
    expect(cookieNames()).toEqual([]);
  });

  it.each([
    ["www.reliqua.ru без редиректа на боевой reliqua.ru", "https://www.reliqua.ru/", "reliqua.ru"],
    ["поддомен", "https://staging.reliqua.ru/", "reliqua.ru"],
  ])(
    "не на боевом хосте (%s) не трогает куки, которые счётчики поставили на боевом",
    async (_, url, siteHost) => {
      // У другого origin свой localStorage — выбора там нет, но куки с Domain=.reliqua.ru
      // общие: стереть их значило бы обнулить посетителя, разрешившего всё на боевом хосте.
      jsdom.reconfigure({ url });
      for (const c of COUNTER_COOKIES) document.cookie = `${c}; Path=/; Domain=.reliqua.ru`;
      const cookies = cookieNames();
      await hydrateLayout(siteHost);
      expect(scripts()).toEqual([]);
      expect(cookieNames()).toEqual(cookies);
      expect(reloadPage).not.toHaveBeenCalled();
    },
  );

  it("локально не трогает куки счётчиков других проектов на localhost", async () => {
    // Куки не делятся по портам: _ga соседнего проекта на localhost видна и здесь.
    jsdom.reconfigure({ url: "http://localhost:3000/" });
    localStorage.setItem(KEY, "necessary");
    document.cookie = "_ga=GA1.1.123456789.1765000000; Path=/";
    await renderLayout("localhost:3000");
    expect(cookieNames()).toEqual(["_ga"]);
  });

  it.each(["reliqua.ru", "antik-one.vercel.app"])(
    "при «Принять все» ничего не стирается — ни при загрузке, ни при повторном выборе (%s)",
    async (siteHost) => {
      localStorage.setItem(KEY, "all");
      plantCounterIds();
      const cookies = cookieNames();
      await renderLayout(siteHost);
      click(button("Настройки cookie"));
      click(button("Принять все"));
      expect(cookieNames()).toEqual(expect.arrayContaining(cookies));
      expect(sorted(storageKeys(localStorage))).toEqual(sorted([KEY, ...COUNTER_KEYS]));
      expect(reloadPage).not.toHaveBeenCalled();
    },
  );

  it("гидратация с сохранённым «Принять все» ничего не стирает", async () => {
    // При гидратации рендер видит серверный снимок согласия (нет выбора) — чистка
    // не должна принять его за отзыв.
    localStorage.setItem(KEY, "all");
    plantCounterIds();
    const cookies = cookieNames();
    await hydrateLayout();
    expect(scripts()).toContain("yandex-metrica");
    expect(cookieNames()).toEqual(expect.arrayContaining(cookies));
    expect(sorted(storageKeys(localStorage))).toEqual(sorted([KEY, ...COUNTER_KEYS]));
  });

  it("загрузка страницы с уже сохранённым «Только необходимые» стирает оставшееся — без перезагрузки", async () => {
    // Отзыв в другой вкладке или до этой правки: идентификаторы остались с прошлых визитов.
    localStorage.setItem(KEY, "necessary");
    plantCounterIds();
    await hydrateLayout();
    expect(scripts()).toEqual([]);
    expect(cookieNames()).toEqual([]);
    expect(storageKeys(localStorage)).toEqual([KEY]);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("отзыв в другой вкладке стирает идентификаторы и в этой", async () => {
    localStorage.setItem(KEY, "all");
    plantCounterIds();
    await renderLayout();
    act(() => {
      localStorage.setItem(KEY, "necessary");
      window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: "necessary" }));
    });
    expect(cookieNames()).toEqual([]);
    expect(storageKeys(localStorage)).toEqual([KEY]);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("чужие куки и ключи не трогает: сессия владельца, корзина, избранное, похожие имена", async () => {
    // Соседи с подчёркиванием и похожими префиксами: чистка не должна разрастись до «всё на _».
    const foreignCookies = ["sb-127-auth-token", "_vercel_jwt", "_gads", "_gaexp", "_gidx"];
    const foreignKeys = ["antik-cart", "antik-favorites", "_grecaptcha", "_ga_local"];
    localStorage.setItem(KEY, "all");
    for (const k of foreignKeys) localStorage.setItem(k, "1");
    for (const c of foreignCookies) document.cookie = `${c}=x; Path=/`;
    plantCounterIds();
    await renderLayout();
    click(button("Настройки cookie"));
    click(button("Только необходимые"));
    expect(sorted(cookieNames())).toEqual(sorted(foreignCookies));
    expect(sorted(storageKeys(localStorage))).toEqual(sorted([KEY, ...foreignKeys]));
  });
});
