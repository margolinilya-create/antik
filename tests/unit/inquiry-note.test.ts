// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const updateInquiryNote = vi.hoisted(() => vi.fn());
vi.mock("@/app/(admin)/admin/actions", () => ({ updateInquiryNote }));

import { InquiryNote } from "@/components/admin/InquiryNote";

const ID = "70000000-0000-4000-8000-000000000001";
let root: Root;
let host: HTMLDivElement;

const textarea = () => host.querySelector("textarea")!;
const saveButton = () => host.querySelector("button")!;
async function type(text: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(textarea(), text);
    textarea().dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function save() {
  await act(async () => saveButton().click());
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  updateInquiryNote.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("InquiryNote", () => {
  it("черновик сохраняет свою версию до явного выбора при конфликте", async () => {
    const first = "2026-12-10T12:00:00Z";
    const second = "2026-12-10T12:01:00Z";
    updateInquiryNote.mockResolvedValueOnce({ error: "Сравните заметки", conflict: { note: "чужая", updatedAt: second } })
      .mockResolvedValueOnce({ ok: true });
    act(() => root.render(createElement(InquiryNote, { updatedAt: first, id: ID, note: null })));
    await type("моя");
    act(() => root.render(createElement(InquiryNote, { updatedAt: second, id: ID, note: "чужая" })));
    await save();
    expect(updateInquiryNote).toHaveBeenCalledWith(ID, "моя", first);
    expect(saveButton().disabled).toBe(true);
    expect(textarea().value).toBe("моя");
    expect(host.textContent).toContain("чужая");
    await act(async () => host.querySelectorAll("button")[1].click());
    expect(updateInquiryNote).toHaveBeenLastCalledWith(ID, "моя", second);
  });

  it("при потере сети текст остаётся в поле и доступна повторная отправка", async () => {
    updateInquiryNote.mockRejectedValueOnce(new Error("network"));
    act(() => root.render(createElement(InquiryNote, { updatedAt: "2026-12-10T12:00:00Z", id: ID, note: null })));
    await type("моя");
    await save();
    expect(textarea().value).toBe("моя");
    expect(saveButton().disabled).toBe(false);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("Нет ответа");
  });

  it("ошибка действия — текст ошибки (role=alert), без «Сохранено», введённое остаётся", async () => {
    updateInquiryNote.mockResolvedValue({ error: "Заявка не найдена — обновите страницу." });
    act(() => root.render(createElement(InquiryNote, { updatedAt: "2026-12-10T12:00:00Z", id: ID, note: null })));
    await type("перезвонить вечером");
    await save();
    expect(updateInquiryNote).toHaveBeenCalledWith(ID, "перезвонить вечером", "2026-12-10T12:00:00Z");
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toBe("Заявка не найдена — обновите страницу.");
    expect(alert?.className).toContain("text-xs");
    expect(alert?.className).toContain("text-red-700");
    expect(host.textContent).not.toContain("Сохранено");
    expect(textarea().value).toBe("перезвонить вечером");
  });

  it("успех — «Сохранено», без ошибки", async () => {
    updateInquiryNote.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(InquiryNote, { updatedAt: "2026-12-10T12:00:00Z", id: ID, note: "старое" })));
    await save();
    expect(host.textContent).toContain("Сохранено");
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it("после ошибки удачное сохранение убирает её", async () => {
    updateInquiryNote.mockResolvedValueOnce({ error: "Не удалось сохранить заметку" }).mockResolvedValueOnce({ ok: true });
    act(() => root.render(createElement(InquiryNote, { updatedAt: "2026-12-10T12:00:00Z", id: ID, note: null })));
    await type("x");
    await save();
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    await save();
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain("Сохранено");
  });
});
