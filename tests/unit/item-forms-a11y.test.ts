// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/lib/analytics", () => ({ useGoalOnSuccess: () => {}, reachGoal: () => {} }));
vi.mock("@/app/(storefront)/leads", () => {
  const ok = async () => ({ ok: true });
  return { makeOffer: ok, requestInfo: ok, waitlistRequest: ok };
});

import { MakeOffer } from "@/components/item/MakeOffer";
import { RequestMedia } from "@/components/item/RequestMedia";
import { WaitlistForm } from "@/components/item/WaitlistForm";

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

const FORMS = [
  ["MakeOffer", MakeOffer, { slug: "vaza" }, "Предложи свою цену"],
  ["RequestMedia", RequestMedia, { slug: "vaza" }, "Запросить фото / видео"],
  ["WaitlistForm", WaitlistForm, { itemSlug: "vaza" }, "Сообщить, если освободится"],
] as const;

const button = (text: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === text) as HTMLButtonElement;

function openForm(Form: ComponentType<never>, props: object, toggle: string) {
  act(() => root.render(createElement(Form, props as never)));
  act(() => button(toggle).click());
  expect(host.querySelector("form")).not.toBeNull();
}

describe("формы карточки предмета: фокус", () => {
  it.each(FORMS)("%s: «Отмена» возвращает фокус на кнопку, открывшую форму", (_n, Form, props, toggle) => {
    openForm(Form as ComponentType<never>, props, toggle);
    act(() => button("Отмена").click());
    expect(host.querySelector("form")).toBeNull();
    expect(document.activeElement).toBe(button(toggle));
  });

  it.each(FORMS)("%s: после отправки фокус на сообщении «отправлено» (role=status)", async (_n, Form, props, toggle) => {
    openForm(Form as ComponentType<never>, props, toggle);
    const form = host.querySelector("form")!;
    for (const el of form.querySelectorAll<HTMLInputElement>("input[required]:not([type=checkbox])")) el.value = "1";
    form.querySelector<HTMLInputElement>("input[type=checkbox]")!.checked = true;
    await act(async () => {
      form.requestSubmit();
    });
    const status = host.querySelector('[role="status"]');
    expect(host.querySelector("form")).toBeNull();
    expect(status).not.toBeNull();
    expect(document.activeElement).toBe(status);
  });
});

describe("формы карточки предмета: видимые подписи полей", () => {
  it.each(FORMS)("%s: у каждого поля <label for>, без aria-label вместо подписи", (_n, Form, props, toggle) => {
    openForm(Form as ComponentType<never>, props, toggle);
    const fields = [...host.querySelectorAll<HTMLElement>("form input:not([type=hidden]):not([type=checkbox]), form textarea")];
    expect(fields.length).toBeGreaterThan(0);
    for (const el of fields) {
      const name = el.getAttribute("name");
      expect(el.id, name!).not.toBe("");
      const label = host.querySelector(`label[for="${el.id}"]`);
      expect(label?.textContent?.trim(), name!).toBeTruthy();
      expect(el.hasAttribute("aria-label"), name!).toBe(false);
    }
  });
});
