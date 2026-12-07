// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/image", () => ({
  default: (p: { src: string; alt: string }) => createElement("img", { src: p.src, alt: p.alt }),
}));

import { Lightbox } from "@/components/item/Lightbox";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const images = ["a", "b", "c"].map((p) => ({ storage_path: p, alt_ru: null, width: null, height: null, blurhash: null }));
let root: Root;
let host: HTMLDivElement;
const onIndexChange = vi.fn();
const onClose = vi.fn();

function render(index: number | null) {
  act(() => root.render(createElement(Lightbox, { images, title: "Ваза", index, onIndexChange, onClose })));
}
const dialog = () => host.querySelector("dialog")!;
const button = (name: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
const key = (k: string) =>
  act(() => {
    dialog().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
  });

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  onIndexChange.mockClear();
  onClose.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Lightbox", () => {
  it("закрыт, пока index = null", () => {
    render(null);
    expect(dialog().hasAttribute("open")).toBe(false);
  });

  it("открывается модально, фокус на «Закрыть просмотр», счётчик", () => {
    render(0);
    expect(dialog().hasAttribute("open")).toBe(true);
    expect(dialog().getAttribute("aria-label")).toBe("Фото: Ваза");
    expect(document.activeElement).toBe(button("Закрыть просмотр"));
    expect(host.textContent).toContain("Фото 1 из 3");
  });

  it("стрелки листают по кругу", () => {
    render(0);
    key("ArrowRight");
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    key("ArrowLeft");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("при зуме стрелки прокручивают фото, а не листают", () => {
    render(0);
    act(() => button("Увеличить фото").click());
    // Подпись кнопки говорит, что она сделает, — без aria-pressed.
    expect(button("Уменьшить фото")).toBeTruthy();
    expect(button("Уменьшить фото").hasAttribute("aria-pressed")).toBe(false);
    key("ArrowRight");
    expect(onIndexChange).not.toHaveBeenCalled();
    key("-");
    expect(button("Увеличить фото")).toBeTruthy();
  });

  it("свайп влево — следующее фото, клик после свайпа не включает зум", () => {
    render(0);
    const stage = host.querySelector<HTMLElement>("[data-stage]")!;
    act(() => {
      stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 300, clientY: 100, isPrimary: true }));
      stage.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: 200, clientY: 105, isPrimary: true }));
      stage.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(button("Увеличить фото")).toBeTruthy();
  });

  it("«Закрыть просмотр» закрывает диалог и сообщает родителю", () => {
    render(1);
    act(() => button("Закрыть просмотр").click());
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
