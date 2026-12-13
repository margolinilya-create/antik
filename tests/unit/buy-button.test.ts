// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import { BuyButton } from "@/components/item/BuyButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/cart/store", () => ({
  useCart: (sel: (s: { add: () => void }) => unknown) => sel({ add: () => {} }),
}));
vi.mock("@/app/(storefront)/leads", () => ({
  waitlistRequest: vi.fn(),
  requestInfo: vi.fn(),
}));
vi.mock("next/link", () => ({
  default: (props: { href: string; children?: unknown }) =>
    createElement("a", { href: props.href }, props.children as never),
}));

const item = { slug: "test-item", title: "Предмет", price: null, image: null } as never;

let root: Root;
let host: HTMLDivElement;

function render(status: "in_stock" | "reserved" | "sold") {
  act(() => root.render(createElement(BuyButton, { item, status })));
}
const button = (text: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === text);

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("BuyButton", () => {
  it("reserved: disabled «В резерве», no «Приобрести», waitlist offered", () => {
    render("reserved");
    expect(button("В резерве")?.disabled).toBe(true);
    expect(button("Приобрести")).toBeUndefined();
    expect(button("Сообщить, если освободится")).toBeDefined();
  });

  it("in_stock: «Запросить стоимость» для предмета без цены", () => {
    render("in_stock");
    expect(button("Запросить стоимость")?.disabled).toBe(false);
    expect(button("Сообщить, если освободится")).toBeUndefined();
  });

  it("sold: disabled «Продано»", () => {
    render("sold");
    expect(button("Продано")?.disabled).toBe(true);
    expect(button("Приобрести")).toBeUndefined();
  });
});
