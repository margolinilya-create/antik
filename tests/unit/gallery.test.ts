// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { reachGoal } = vi.hoisted(() => ({ reachGoal: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));
vi.mock("next/image", () => ({
  default: (p: { src: string; alt: string; placeholder?: string; style?: { objectFit?: string } }) =>
    createElement("img", { src: p.src, alt: p.alt, "data-placeholder": p.placeholder, "data-fit": p.style?.objectFit }),
}));

import { Gallery } from "@/components/item/Gallery";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const img = (p: string) => ({ storage_path: p, alt_ru: null, width: null, height: null, blurhash: null, blur_data_url: null as string | null });
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const render = (images: ReturnType<typeof img>[]) =>
  act(() => root.render(createElement(Gallery, { images, title: "Ваза" })));

describe("Gallery", () => {
  it("на главной стрелки листают ракурсы по кругу, озвучивая текущий номер", () => {
    const images = [img("a"), img("b"), img("c")];
    act(() => root.render(createElement(Gallery, { images, title: "Чаша", feature: true })));
    const click = (label: string) => act(() => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click());
    const status = host.querySelector('[role="status"]')!;
    click("Предыдущее фото");
    expect(status.textContent).toBe("Фото 3 из 3");
    click("Следующее фото");
    expect(status.textContent).toBe("Фото 1 из 3");
  });

  it("лента слайдов и миниатюры с понятными подписями", () => {
    render([img("a"), img("b"), img("c")]);
    expect(host.querySelectorAll("[data-slide]")).toHaveLength(3);
    expect(host.querySelector('[aria-label="Показать фото 2 из 3"]')).not.toBeNull();
    expect(host.querySelector('[data-slide="0"]')!.getAttribute("tabindex")).toBe("0");
    expect(host.querySelector('[data-slide="1"]')!.getAttribute("tabindex")).toBe("-1");
  });

  it("у фото с blur_data_url — размытый плейсхолдер с contain", () => {
    render([{ ...img("a.webp"), blur_data_url: "data:image/webp;base64,UklGRiQAAABXRUJQ" }, img("b.webp")]);
    const [first, second] = host.querySelectorAll("[data-slide] img");
    expect(first.getAttribute("data-placeholder")).toBe("blur");
    expect(first.getAttribute("data-fit")).toBe("contain");
    expect(second.hasAttribute("data-placeholder")).toBe(false);
  });

  it("миниатюра делает фото текущим", () => {
    render([img("a"), img("b")]);
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="Показать фото 2 из 2"]')!.click());
    expect(host.querySelector('[aria-label="Показать фото 2 из 2"]')!.getAttribute("aria-current")).toBe("true");
    expect(host.querySelector('[aria-label="Показать фото 1 из 2"]')!.hasAttribute("aria-current")).toBe(false);
  });

  it("клик по фото открывает лайтбокс и шлёт цель; закрытие возвращает фокус на слайд", () => {
    render([img("a"), img("b")]);
    act(() => host.querySelector<HTMLButtonElement>('[data-slide="0"]')!.click());
    expect(host.querySelector("dialog")!.hasAttribute("open")).toBe(true);
    expect(reachGoal).toHaveBeenCalledWith("lightbox_open");
    act(() => host.querySelector<HTMLButtonElement>('button[aria-label="Закрыть просмотр"]')!.click());
    expect(host.querySelector("dialog")!.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(host.querySelector('[data-slide="0"]'));
  });

  it("лента — карусель со слайдами «i из n»; смена фото озвучивается статусом", () => {
    render([img("a"), img("b"), img("c")]);
    const carousel = host.querySelector('[aria-roledescription="карусель"]')!;
    expect(carousel.getAttribute("role")).toBe("region");
    expect(carousel.getAttribute("aria-label")).toBe("Фото: Ваза");
    const slides = carousel.querySelectorAll('[role="group"][aria-roledescription="слайд"]');
    expect([...slides].map((s) => s.getAttribute("aria-label"))).toEqual(["1 из 3", "2 из 3", "3 из 3"]);
    const status = host.querySelector('[role="status"]')!;
    expect(status.textContent).toBe("Фото 1 из 3");
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="Показать фото 3 из 3"]')!.click());
    expect(status.textContent).toBe("Фото 3 из 3");
  });

  it.each([
    [true, "instant"],
    [false, "smooth"],
  ])("миниатюра листает ленту; «меньше движения» = %s → %s", (reduce, behavior) => {
    const matchMedia = vi.fn(() => ({ matches: reduce }) as MediaQueryList);
    vi.stubGlobal("matchMedia", matchMedia);
    const scrollTo = vi.fn();
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTo");
    HTMLElement.prototype.scrollTo = scrollTo as never;
    try {
      render([img("a"), img("b")]);
      act(() => host.querySelector<HTMLButtonElement>('[aria-label="Показать фото 2 из 2"]')!.click());
      expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior }));
    } finally {
      vi.unstubAllGlobals();
      if (original) Object.defineProperty(HTMLElement.prototype, "scrollTo", original);
      else delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("плавная прокрутка миниатюрой не озвучивает промежуточные слайды; свайп потом обновляет номер", () => {
    render([img("a"), img("b"), img("c"), img("d")]);
    const track = host.querySelector<HTMLElement>('[aria-roledescription="карусель"]')!;
    Object.defineProperty(track, "clientWidth", { value: 100, configurable: true });
    let left = 0;
    Object.defineProperty(track, "scrollLeft", { get: () => left, configurable: true });
    const scrollTo = (x: number) => {
      left = x;
      act(() => {
        track.dispatchEvent(new Event("scroll", { bubbles: true }));
      });
    };
    const status = host.querySelector('[role="status"]')!;
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="Показать фото 4 из 4"]')!.click());
    expect(status.textContent).toBe("Фото 4 из 4");
    scrollTo(100);
    expect(status.textContent).toBe("Фото 4 из 4");
    scrollTo(200);
    expect(status.textContent).toBe("Фото 4 из 4");
    scrollTo(300);
    expect(status.textContent).toBe("Фото 4 из 4");
    // цель достигнута — ручной свайп снова обновляет номер
    scrollTo(100);
    expect(status.textContent).toBe("Фото 2 из 4");
  });

  it("без фото — заглушка, без лайтбокса", () => {
    render([]);
    expect(host.querySelector("img")!.getAttribute("src")).toBe("/placeholder.svg");
    expect(host.querySelector("dialog")).toBeNull();
  });
});
