// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/admin/inquiries"}
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Перезагрузку документа jsdom не выполнит — считаем вызовы.
const reloadPage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/reload", () => ({ reloadPage }));

type W = Window & { ym?: unknown; gtag?: unknown };
let root: Root | null = null;
let host: HTMLDivElement;

async function mountGuard() {
  const { AnalyticsGuard } = await import("@/components/admin/AnalyticsGuard");
  root = createRoot(host);
  act(() => root!.render(createElement(AnalyticsGuard)));
}
function unmount() {
  act(() => root?.unmount());
  root = null;
}
function addScript(src: string) {
  const s = document.createElement("script");
  s.src = src;
  s.setAttribute("data-test", "");
  document.head.appendChild(s);
}

beforeEach(() => {
  reloadPage.mockClear();
  sessionStorage.clear();
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => {
  unmount();
  host.remove();
  delete (window as W).ym;
  delete (window as W).gtag;
  document.querySelectorAll("script[data-test]").forEach((s) => s.remove());
});

describe("<AnalyticsGuard> — счётчики витрины не пишут админку", () => {
  it("счётчиков нет — без перезагрузки", async () => {
    await mountGuard();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("window.ym (Метрика с Вебвизором) — перезагрузка", async () => {
    (window as W).ym = () => {};
    await mountGuard();
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("window.gtag (GA) — перезагрузка", async () => {
    (window as W).gtag = () => {};
    await mountGuard();
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it.each([
    "https://mc.yandex.ru/metrika/tag.js?id=114910294",
    "https://www.googletagmanager.com/gtag/js?id=G-TEST123",
  ])("скрипт %s в документе — перезагрузка", async (src) => {
    addScript(src);
    await mountGuard();
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("посторонний скрипт — без перезагрузки", async () => {
    addScript("https://example.com/metrika/tag.js");
    await mountGuard();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("счётчики пережили перезагрузку (не с витрины) — второй раз не перезагружает, без цикла", async () => {
    (window as W).ym = () => {};
    await mountGuard();
    expect(reloadPage).toHaveBeenCalledTimes(1);
    unmount();
    // «Новый документ», а ym всё ещё есть — например, его определило расширение браузера.
    await mountGuard();
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("после чистого документа защита от цикла сбрасывается", async () => {
    (window as W).ym = () => {};
    await mountGuard();
    unmount();
    delete (window as W).ym;
    await mountGuard(); // чистый документ после перезагрузки
    unmount();
    (window as W).ym = () => {}; // снова пришли с витрины клиентским переходом
    await mountGuard();
    expect(reloadPage).toHaveBeenCalledTimes(2);
  });
});
