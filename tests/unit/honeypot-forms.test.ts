// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MakeOffer } from "@/components/item/MakeOffer";
import { RequestMedia } from "@/components/item/RequestMedia";
import { WaitlistForm } from "@/components/item/WaitlistForm";
import { SellForm } from "@/components/marketing/SellForm";
import { SourcingForm } from "@/components/marketing/SourcingForm";
import { Newsletter } from "@/components/marketing/Newsletter";
import { CartView } from "@/app/(storefront)/cart/CartView";
import { useCart } from "@/lib/cart/store";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Серверные действия здесь не вызываются — форма только рендерится.
vi.mock("@/app/(storefront)/leads", () => {
  const noop = async () => ({});
  return {
    makeOffer: noop,
    requestInfo: noop,
    waitlistRequest: noop,
    sellRequest: noop,
    sourcingRequest: noop,
    subscribeNewsletter: noop,
  };
});
vi.mock("@/app/(storefront)/cart/actions", () => ({ submitCartInquiry: async () => ({}) }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) =>
    createElement("a", { href: p.href }, p.children as never),
}));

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
  useCart.setState({ items: [] });
});

function renderForm(Form: ComponentType<never>, props: object, toggle?: string) {
  act(() => root.render(createElement(Form, props as never)));
  if (toggle) {
    const btn = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === toggle);
    expect(btn, toggle).toBeDefined();
    act(() => btn!.click());
  }
  return host.querySelector("form")!;
}

/** Ловушка для ботов (SPAM-1): общий компонент, поле extra_info, спрятано от всех, кроме ботов. */
function expectTrap(form: HTMLFormElement) {
  const inputs = form.querySelectorAll<HTMLInputElement>('input[name="extra_info"]');
  expect(inputs).toHaveLength(1);
  const input = inputs[0];
  expect(input.type).toBe("text"); // не hidden: такие поля простые боты пропускают
  expect(input.tabIndex).toBe(-1);
  expect(input.getAttribute("autocomplete")).toBe("off");
  expect(input.value).toBe("");
  const label = form.querySelector<HTMLLabelElement>(`label[for="${input.id}"]`);
  expect(input.id).not.toBe("");
  expect(label?.textContent).toBe("Не заполняйте это поле");
  const wrapper = input.closest<HTMLElement>('[aria-hidden="true"]');
  expect(wrapper).not.toBeNull();
  expect(wrapper!.contains(label!)).toBe(true);
  // Убрано за экран стилем, а не скрыто: ни display:none, ни hidden.
  expect(wrapper!.hidden).toBe(false);
  expect(wrapper!.style.display).not.toBe("none");
  expect(wrapper!.style.visibility).not.toBe("hidden");
  expect(wrapper!.style.position).toBe("absolute");
  expect(parseInt(wrapper!.style.left, 10)).toBeLessThanOrEqual(-1000);
}

describe("ловушка для ботов во всех формах заявок и подписки", () => {
  it.each([
    ["MakeOffer", MakeOffer, { slug: "vaza" }, "Предложи свою цену"],
    ["RequestMedia", RequestMedia, { slug: "vaza" }, "Запросить фото / видео"],
    ["WaitlistForm", WaitlistForm, { itemSlug: "vaza" }, "Сообщить, если освободится"],
    ["SellForm", SellForm, {}, undefined],
    ["SourcingForm", SourcingForm, {}, undefined],
    ["Newsletter", Newsletter, { source: "footer" }, undefined],
  ] as const)("%s", (_name, Form, props, toggle) => {
    expectTrap(renderForm(Form as ComponentType<never>, props, toggle));
  });

  it("CartView (оформление заявки в корзине)", () => {
    useCart.setState({
      items: [{ slug: "vaza", title: "Ваза", price: null, currency: "RUB", price_on_request: true }],
    });
    expectTrap(renderForm(CartView as ComponentType<never>, {}));
  });

  it("поле ловушки не пересекается по id с другими полями страницы с двумя подписками", () => {
    act(() =>
      root.render(
        createElement("div", null, createElement(Newsletter, { source: "footer" }), createElement(Newsletter, { source: "home" })),
      ),
    );
    const ids = [...host.querySelectorAll('input[name="extra_info"]')].map((i) => i.id);
    expect(new Set(ids).size).toBe(2);
  });
});
