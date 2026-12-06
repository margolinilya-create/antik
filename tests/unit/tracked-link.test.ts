// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { reachGoal } = vi.hoisted(() => ({ reachGoal: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ reachGoal }));

import { TrackedLink } from "@/components/analytics/TrackedLink";

let root: Root;
let host: HTMLDivElement;
const stopNavigation = (e: Event) => e.preventDefault();

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  document.addEventListener("click", stopNavigation, true);
  reachGoal.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.removeEventListener("click", stopNavigation, true);
});

describe("TrackedLink", () => {
  it("цель без параметров", () => {
    act(() => root.render(createElement(TrackedLink, { href: "tel:+70000000000", goal: "phone_click", children: "Позвонить" })));
    host.querySelector("a")!.click();
    expect(reachGoal).toHaveBeenCalledWith("phone_click", undefined);
    expect(host.querySelector("a")!.getAttribute("target")).toBeNull();
  });

  it("цель с параметрами; внешняя ссылка — в новой вкладке", () => {
    const params = { channel: "telegram", place: "item" };
    act(() =>
      root.render(
        createElement(TrackedLink, { href: "https://t.me/test_channel", goal: "messenger_click", params, children: "Telegram" }),
      ),
    );
    const a = host.querySelector("a")!;
    a.click();
    expect(reachGoal).toHaveBeenCalledWith("messenger_click", params);
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
  });
});
