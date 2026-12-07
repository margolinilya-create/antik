// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/(admin)/admin/inquiries/actions", () => ({
  markInquirySold: vi.fn(),
  releaseInquiryReservation: vi.fn(),
  reserveFromInquiry: vi.fn(),
}));

import AdminError from "@/app/(admin)/admin/error";
import { InquiryReservation } from "@/components/admin/InquiryReservation";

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

describe("экран ошибки админки (app/(admin)/admin/error.tsx)", () => {
  const error = Object.assign(new Error("getTaxonomyOptions.eras: 57014 секретная подробность"), { digest: "D1G3ST42" });

  it("заголовок, текст, role=alert; ни сообщения ошибки, ни digest", () => {
    act(() => root.render(createElement(AdminError, { error, retry: vi.fn(), reset: vi.fn() })));
    const alert = host.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(host.querySelector("h1, h2")?.textContent).toBe("Не удалось загрузить данные");
    expect(host.textContent).toContain("Сервер базы данных не ответил. Данные не потеряны — попробуйте ещё раз.");
    expect(host.innerHTML).not.toContain("57014");
    expect(host.innerHTML).not.toContain("секретная");
    expect(host.innerHTML).not.toContain("D1G3ST42");
    // Своя разметка админки, не страница ошибки витрины.
    expect(host.textContent).not.toContain("Что-то пошло не так");
  });

  it("«Повторить» вызывает retry (перезапрос сегмента), а не reset", () => {
    const retry = vi.fn();
    const reset = vi.fn();
    act(() => root.render(createElement(AdminError, { error, retry, reset })));
    const button = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Повторить");
    expect(button).toBeDefined();
    act(() => button!.click());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(reset).not.toHaveBeenCalled();
  });
});

describe("InquiryReservation: предметы заявки не загрузились (B11)", () => {
  it("заметка вместо списка, кнопок резерва нет", () => {
    act(() => root.render(createElement(InquiryReservation, { inquiryId: "q1", items: [], failed: true })));
    expect(host.textContent).toContain("Предметы заявки не загрузились.");
    expect(host.querySelectorAll("button")).toHaveLength(0);
  });

  it("без сбоя — кнопка «Зарезервировать», как раньше", () => {
    const items = [{ id: "i1", slug: "vaza", title_ru: "Ваза", status: "in_stock" as const, reserved_here: false, sold_here: false }];
    act(() => root.render(createElement(InquiryReservation, { inquiryId: "q1", items })));
    expect(host.textContent).not.toContain("не загрузились");
    expect([...host.querySelectorAll("button")].map((b) => b.textContent?.trim())).toEqual(["Зарезервировать"]);
  });
});
