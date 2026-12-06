// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { reachGoal } = vi.hoisted(() => ({ reachGoal: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));

import { ShareButtons } from "@/components/item/ShareButtons";

const props = { url: "https://example.com/item/vaza", title: "Ваза" };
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
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("ShareButtons", () => {
  it("без системного меню — Telegram, ВКонтакте и копирование", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    act(() => root.render(createElement(ShareButtons, props)));
    expect(host.querySelector('a[aria-label="Поделиться в Telegram"]')).not.toBeNull();
    expect(host.querySelector('a[aria-label="Поделиться во ВКонтакте"]')).not.toBeNull();

    const copy = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("Скопировать ссылку"))!;
    await act(async () => copy.click());
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("utm_medium=copy"));
    expect(reachGoal).toHaveBeenCalledWith("share_click", { network: "copy" });
    expect(host.querySelector('[role="status"]')!.textContent).toBe("Ссылка скопирована");
  });

  it("с системным меню — одна кнопка «Отправить ссылку»", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    act(() => root.render(createElement(ShareButtons, props)));
    expect(host.querySelector('a[aria-label="Поделиться в Telegram"]')).toBeNull();
    const send = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("Отправить ссылку"))!;
    await act(async () => send.click());
    expect(share).toHaveBeenCalledWith({ title: "Ваза", url: expect.stringContaining("utm_medium=native") });
    expect(reachGoal).toHaveBeenCalledWith("share_click", { network: "native" });
  });

  it("отмена системного меню не считается шарингом и не копирует", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("cancel", "AbortError"));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    act(() => root.render(createElement(ShareButtons, props)));
    const send = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("Отправить ссылку"))!;
    await act(async () => send.click());
    expect(reachGoal).not.toHaveBeenCalled();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("NotAllowedError — запасное копирование ссылки", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    act(() => root.render(createElement(ShareButtons, props)));
    const send = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("Отправить ссылку"))!;
    await act(async () => send.click());
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("utm_medium=copy"));
    expect(reachGoal).toHaveBeenCalledWith("share_click", { network: "copy" });
    expect(host.querySelector('[role="status"]')!.textContent).toBe("Ссылка скопирована");
  });

  it("пустой статус — sr-only, чтобы не давать лишний gap", () => {
    act(() => root.render(createElement(ShareButtons, props)));
    expect(host.querySelector('[role="status"]')!.className).toContain("sr-only");
  });
});
