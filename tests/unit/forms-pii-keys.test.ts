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

/** Поля с персональными данными (152-ФЗ): их нажатия Метрика записывать не должна. */
const PII = ["customer_name", "phone", "email", "telegram", "message_ru"];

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

/** Рендерит форму; формы на карточке предмета сначала раскрываются кнопкой. */
function renderForm(Form: ComponentType<never>, props: object, toggle?: string) {
  act(() => root.render(createElement(Form, props as never)));
  if (toggle) {
    const btn = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === toggle);
    expect(btn, toggle).toBeDefined();
    act(() => btn!.click());
  }
  return [...host.querySelectorAll<HTMLElement>("form input, form textarea")].filter((el) =>
    PII.includes(el.getAttribute("name") ?? ""),
  );
}

describe("ym-disable-keys на полях с ПДн во всех формах заявок и подписки", () => {
  it.each([
    ["MakeOffer", MakeOffer, { slug: "vaza" }, "Предложи свою цену", 3],
    ["RequestMedia", RequestMedia, { slug: "vaza" }, "Запросить фото / видео", 4],
    ["WaitlistForm", WaitlistForm, { itemSlug: "vaza" }, "Сообщить, если освободится", 4],
    ["SellForm", SellForm, {}, undefined, 5],
    ["SourcingForm", SourcingForm, {}, undefined, 5],
    ["Newsletter", Newsletter, { source: "footer" }, undefined, 1],
  ] as const)("%s", (_name, Form, props, toggle, count) => {
    const fields = renderForm(Form as ComponentType<never>, props, toggle);
    expect(fields).toHaveLength(count);
    for (const el of fields) {
      expect(el.classList.contains("ym-disable-keys"), el.getAttribute("name")!).toBe(true);
    }
  });

  it("CartView (оформление заявки в корзине)", () => {
    useCart.setState({
      items: [{ slug: "vaza", title: "Ваза", price: null, currency: "RUB", price_on_request: true }],
    });
    const fields = renderForm(CartView as ComponentType<never>, {});
    expect(fields).toHaveLength(5);
    for (const el of fields) {
      expect(el.classList.contains("ym-disable-keys"), el.getAttribute("name")!).toBe(true);
    }
  });
});

/** Поля контактов подсказывают браузеру автозаполнение (WCAG 1.3.5). */
const AUTOCOMPLETE: Record<string, string> = { customer_name: "name", phone: "tel", email: "email" };

describe("autocomplete на полях имени, телефона и почты", () => {
  it.each([
    ["MakeOffer", MakeOffer, { slug: "vaza" }, "Предложи свою цену"],
    ["RequestMedia", RequestMedia, { slug: "vaza" }, "Запросить фото / видео"],
    ["WaitlistForm", WaitlistForm, { itemSlug: "vaza" }, "Сообщить, если освободится"],
    ["SellForm", SellForm, {}, undefined],
    ["SourcingForm", SourcingForm, {}, undefined],
    ["Newsletter", Newsletter, { source: "footer" }, undefined],
  ] as const)("%s", (_name, Form, props, toggle) => {
    const fields = renderForm(Form as ComponentType<never>, props, toggle).filter(
      (el) => (el.getAttribute("name") ?? "") in AUTOCOMPLETE,
    );
    expect(fields.length).toBeGreaterThan(0);
    for (const el of fields) {
      const name = el.getAttribute("name")!;
      expect(el.getAttribute("autocomplete"), name).toBe(AUTOCOMPLETE[name]);
    }
  });

  it("CartView", () => {
    useCart.setState({
      items: [{ slug: "vaza", title: "Ваза", price: null, currency: "RUB", price_on_request: true }],
    });
    const fields = renderForm(CartView as ComponentType<never>, {}).filter(
      (el) => (el.getAttribute("name") ?? "") in AUTOCOMPLETE,
    );
    expect(fields).toHaveLength(3);
    for (const el of fields) expect(el.getAttribute("autocomplete")).toBe(AUTOCOMPLETE[el.getAttribute("name")!]);
  });
});
