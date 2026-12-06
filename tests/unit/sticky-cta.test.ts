// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { readFileSync } from "node:fs";
import path from "node:path";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { push, add, reachGoal } = vi.hoisted(() => ({ push: vi.fn(), add: vi.fn(), reachGoal: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/cart/store", () => ({ useCart: (sel: (s: { add: typeof add }) => unknown) => sel({ add }) }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));

import { StickyItemCta } from "@/components/item/StickyItemCta";

class FakeObserver {
  static last: FakeObserver | null = null;
  constructor(public cb: IntersectionObserverCallback) {
    FakeObserver.last = this;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
  fire(isIntersecting: boolean, top: number) {
    act(() => this.cb([{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry], this as never));
  }
}

const item = { slug: "test-item", title: "Ваза «Ирис»", price: null, currency: "RUB", price_on_request: true } as const;
let root: Root;
let host: HTMLDivElement;
let cta: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  cta = document.createElement("div");
  cta.id = "item-cta";
  document.body.appendChild(cta);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  push.mockClear();
  add.mockClear();
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  cta.remove();
  vi.unstubAllGlobals();
});

const bar = () => host.querySelector<HTMLElement>("[data-sticky-cta]");
const render = (status: "in_stock" | "reserved" | "sold") =>
  act(() => root.render(createElement(StickyItemCta, { item: { ...item }, status })));

describe("StickyItemCta", () => {
  it("видна, только когда блок CTA ушёл вверх за экран", () => {
    render("in_stock");
    expect(bar()!.className).toContain("invisible");
    FakeObserver.last!.fire(false, -240);
    expect(bar()!.className).not.toContain("invisible");
    FakeObserver.last!.fire(true, 120);
    expect(bar()!.className).toContain("invisible");
    FakeObserver.last!.fire(false, 900); // CTA ещё ниже экрана — панель не нужна
    expect(bar()!.className).toContain("invisible");
  });

  it("прыжок мимо блока без колбэка наблюдателя: панель показывает событие scroll", async () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
    render("in_stock");
    expect(bar()!.className).toContain("invisible");
    cta.getBoundingClientRect = () => ({ bottom: -300, top: -500 }) as DOMRect;
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(bar()!.className).not.toContain("invisible");
  });

  it("«Приобрести»: цель, корзина, оформление", () => {
    render("in_stock");
    expect(bar()!.textContent).toContain("Ваза «Ирис»");
    act(() => bar()!.querySelector("button")!.click());
    expect(reachGoal).toHaveBeenCalledWith("sticky_cta_click");
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ slug: "test-item" }));
    expect(push).toHaveBeenCalledWith("/cart");
  });

  it("в резерве — неактивная кнопка и ссылка к листу ожидания", () => {
    render("reserved");
    const button = bar()!.querySelector("button")!;
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe("В резерве");
    expect(bar()!.querySelector("a")!.getAttribute("href")).toBe("#item-cta");
    // Мелкий текст ссылки, поле касания — за счёт вертикальных отступов, как у кнопки (WCAG 2.5.8).
    expect(bar()!.querySelector("a")!.classList.contains("py-3")).toBe(true);
  });

  it("проданный — панели нет", () => {
    render("sold");
    expect(bar()).toBeNull();
  });

  it("панель прячется под cookie-баннером (правило в globals.css и атрибут баннера)", () => {
    const repo = path.resolve(__dirname, "../..");
    const css = readFileSync(path.join(repo, "app/globals.css"), "utf8");
    expect(css).toMatch(/html:has\(\[data-cookie-banner\]\)\s+\[data-sticky-cta\]\s*\{\s*display:\s*none;?\s*\}/);
    expect(readFileSync(path.join(repo, "components/marketing/CookieBanner.tsx"), "utf8")).toContain("data-cookie-banner");
  });
});
