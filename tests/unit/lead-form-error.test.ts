// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { FormError, useLeadForm } from "@/components/forms/lead-form";
import type { LeadState } from "@/lib/lead-form";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * П. 15: узел ошибки (role="alert") пересоздаётся по ответу сервера, а не по нажатию «Отправить».
 * Иначе на второй отправке прежняя (устаревшая) ошибка озвучивается ещё до ответа, а пришедший ответ
 * с тем же текстом не озвучивается вовсе.
 */
let resolveReply: (s: LeadState) => void = () => {};
const action = () => new Promise<LeadState>((r) => (resolveReply = r));

function Form() {
  const { formProps, error } = useLeadForm(action, "t", "lead_sell");
  return createElement(
    "form",
    formProps,
    createElement("input", { name: "phone", "aria-label": "Телефон" }),
    createElement("input", { name: "email", "aria-label": "Email" }),
    createElement(FormError, error),
    createElement("button", null, "go"),
  );
}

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

const alertNode = () => host.querySelector('[role="alert"]');
async function submit() {
  await act(async () => {
    host.querySelector("form")!.requestSubmit();
  });
}
async function reply(s: LeadState) {
  await act(async () => resolveReply(s));
}

describe("FormError — новый узел на каждый ответ, не на каждое нажатие", () => {
  it("пока ответа нет, прежний узел не пересоздаётся; ответ с тем же текстом — новый узел", async () => {
    act(() => root.render(createElement(Form)));
    await submit();
    await reply({ error: "Сервер недоступен" });
    const first = alertNode();
    expect(first?.textContent).toBe("Сервер недоступен");

    await submit(); // вторая отправка, ответа ещё нет
    expect(alertNode()).toBe(first); // старый текст не озвучивается повторно

    await reply({ error: "Сервер недоступен" });
    expect(alertNode()?.textContent).toBe("Сервер недоступен");
    expect(alertNode()).not.toBe(first); // тот же текст — новый узел: озвучится
  });

  it("новая ошибка фокусирует поле, повторная отправка не возвращает фокус к прежней ошибке до ответа", async () => {
    act(() => root.render(createElement(Form)));
    const phone = host.querySelector<HTMLInputElement>('input[name="phone"]')!;
    const email = host.querySelector<HTMLInputElement>('input[name="email"]')!;
    phone.value = "abc";
    email.value = "collector@example.com";
    await submit();
    await reply({ error: "Исправьте телефон", field: "phone" });
    expect(document.activeElement).toBe(phone);

    email.focus();
    await submit();
    expect(document.activeElement).toBe(email);
    await reply({ error: "Исправьте телефон", field: "phone" });
    expect(document.activeElement).toBe(phone);
    expect(phone.value).toBe("abc");
    expect(email.value).toBe("collector@example.com");
  });
});
