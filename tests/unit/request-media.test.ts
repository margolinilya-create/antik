// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/app/(storefront)/leads", () => ({ requestInfo: vi.fn() }));
vi.mock("next/link", () => ({
  default: (props: { href: string; children?: unknown }) => createElement("a", { href: props.href }, props.children as never),
}));

import { RequestMedia } from "@/components/item/RequestMedia";
import { RequestMediaLink } from "@/components/item/RequestMediaLink";
import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "@/components/item/anchors";

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("RequestMedia", () => {
  it("закрытая форма — кнопка с якорем", () => {
    act(() => root.render(createElement(RequestMedia, { slug: "test-item" })));
    const button = host.querySelector(`#${REQUEST_MEDIA_ID}`)!;
    expect(button.tagName).toBe("BUTTON");
    expect(button.textContent).toBe("Запросить фото / видео");
  });

  it("событие окна открывает форму и ставит фокус в «Имя»", () => {
    act(() => root.render(createElement(RequestMedia, { slug: "test-item" })));
    act(() => {
      window.dispatchEvent(new Event(REQUEST_MEDIA_EVENT));
    });
    expect(host.querySelector(`form#${REQUEST_MEDIA_ID}`)).not.toBeNull();
    expect(document.activeElement?.getAttribute("name")).toBe("customer_name");
  });

  it("RequestMediaLink шлёт событие и ведёт на якорь формы", () => {
    const listener = vi.fn();
    window.addEventListener(REQUEST_MEDIA_EVENT, listener);
    act(() => root.render(createElement(RequestMediaLink, null, "Запросить фото и отчёт о состоянии")));
    const a = host.querySelector("a")!;
    expect(a.getAttribute("href")).toBe(`#${REQUEST_MEDIA_ID}`);
    act(() => a.click());
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(REQUEST_MEDIA_EVENT, listener);
  });
});
