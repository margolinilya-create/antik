// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/item/vaza?utm_source=yandex"}
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import { writeConsent } from "@/lib/consent";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;

async function mount(siteHost: string) {
  const { AttributionCapture } = await import("@/components/analytics/AttributionCapture");
  root = createRoot(host);
  act(() => root!.render(createElement(AttributionCapture, { siteHost })));
}
const clearCookie = () => {
  document.cookie = "reliqua_ft=; Path=/; Max-Age=0";
};
const cookieValue = () =>
  document.cookie
    .split("; ")
    .find((c) => c.startsWith("reliqua_ft="))
    ?.slice("reliqua_ft=".length);

beforeEach(() => {
  localStorage.clear();
  clearCookie();
  host = document.createElement("div");
  document.body.appendChild(host);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  clearCookie();
});

describe("<AttributionCapture>", () => {
  it("«all» на боевом хосте — кука с landing и ts", async () => {
    localStorage.setItem("antik-cookie-consent", "all");
    await mount("reliqua.ru");
    const { parseAttributionCookie } = await import("@/lib/attribution-schema");
    const parsed = parseAttributionCookie(cookieValue());
    expect(parsed).toMatchObject({ landing: "/item/vaza", utm_source: "yandex" });
    expect(parsed?.ts).toBeTruthy();
  });

  it("существующую куку не перезаписывает", async () => {
    localStorage.setItem("antik-cookie-consent", "all");
    document.cookie = "reliqua_ft=first; Path=/";
    await mount("reliqua.ru");
    expect(cookieValue()).toBe("first");
  });

  it("«necessary» с существующей кукой — кука удаляется", async () => {
    localStorage.setItem("antik-cookie-consent", "necessary");
    document.cookie = "reliqua_ft=first; Path=/";
    await mount("reliqua.ru");
    expect(cookieValue()).toBeUndefined();
  });

  it("отзыв во время сессии («all» → «necessary») — кука удаляется", async () => {
    localStorage.setItem("antik-cookie-consent", "all");
    document.cookie = "reliqua_ft=first; Path=/";
    await mount("reliqua.ru");
    expect(cookieValue()).toBe("first");
    act(() => writeConsent("necessary"));
    expect(cookieValue()).toBeUndefined();
  });

  it("нет выбора — ничего", async () => {
    await mount("reliqua.ru");
    expect(cookieValue()).toBeUndefined();
  });

  it("«all», но хост не боевой — ничего", async () => {
    localStorage.setItem("antik-cookie-consent", "all");
    await mount("antik-one.vercel.app");
    expect(cookieValue()).toBeUndefined();
  });

  it("«all» на самом *.vercel.app (боевой деплой до своего домена) — ничего", async () => {
    localStorage.setItem("antik-cookie-consent", "all");
    const real = window.location;
    Object.defineProperty(window, "location", {
      value: new URL("https://antik-one.vercel.app/item/vaza?utm_source=yandex"),
      configurable: true,
    });
    try {
      await mount("antik-one.vercel.app");
      expect(cookieValue()).toBeUndefined();
    } finally {
      Object.defineProperty(window, "location", { value: real, configurable: true });
    }
  });

  it("согласие после перехода на другую страницу — landing и метки страницы входа", async () => {
    await mount("reliqua.ru");
    history.pushState(null, "", "/catalog");
    act(() => writeConsent("all"));
    const { parseAttributionCookie } = await import("@/lib/attribution-schema");
    expect(parseAttributionCookie(cookieValue())).toMatchObject({ landing: "/item/vaza", utm_source: "yandex" });
  });
});
