// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ComponentProps } from "react";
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

// children — отдельным аргументом (react/no-children-prop), а типы требуют их в пропсах: честный каст.
const link = (props: Omit<ComponentProps<typeof TrackedLink>, "children">, text: string) =>
  createElement(TrackedLink, props as ComponentProps<typeof TrackedLink>, text);

describe("TrackedLink", () => {
  it("цель без параметров", () => {
    act(() => root.render(link({ href: "tel:+70000000000", goal: "phone_click" }, "Позвонить")));
    host.querySelector("a")!.click();
    expect(reachGoal).toHaveBeenCalledWith("phone_click", undefined);
    expect(host.querySelector("a")!.getAttribute("target")).toBeNull();
  });

  it("цель с параметрами; внешняя ссылка — в новой вкладке", () => {
    const params = { channel: "telegram", place: "item" };
    act(() =>
      root.render(
        link({ href: "https://t.me/test_channel", goal: "messenger_click", params }, "Telegram"),
      ),
    );
    const a = host.querySelector("a")!;
    a.click();
    expect(reachGoal).toHaveBeenCalledWith("messenger_click", params);
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
  });
});
