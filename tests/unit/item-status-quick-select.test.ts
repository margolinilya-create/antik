// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const refresh = vi.hoisted(() => vi.fn());
const setItemStatus = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/app/(admin)/admin/actions", () => ({ setItemStatus }));

import { ItemStatusQuickSelect } from "@/components/admin/ItemStatusQuickSelect";

const ID = "90000000-0000-4000-8000-000000000001";
let root: Root;
let host: HTMLDivElement;
const select = () => host.querySelector("select")!;
async function choose(value: string) {
  await act(async () => {
    select().value = value;
    select().dispatchEvent(new Event("change", { bubbles: true }));
  });
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  refresh.mockReset();
  setItemStatus.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ItemStatusQuickSelect", () => {
  it("ошибка — список возвращается к прежнему статусу, текст ошибки виден, refresh", async () => {
    setItemStatus.mockResolvedValue({ error: "Не удалось сменить статус. Попробуйте ещё раз." });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, slug: "vaza", title: "Ваза", status: "in_stock" })));
    await choose("sold");
    expect(setItemStatus).toHaveBeenCalledWith(ID, "vaza", "sold");
    expect(select().value).toBe("in_stock");
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toBe("Не удалось сменить статус. Попробуйте ещё раз.");
    expect(alert?.className).toBe("mt-1 text-xs text-red-700");
    expect(refresh).toHaveBeenCalled();
  });

  it("успех — новое значение остаётся, ошибки нет, refresh", async () => {
    setItemStatus.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, slug: "vaza", title: "Ваза", status: "in_stock" })));
    await choose("reserved");
    expect(select().value).toBe("reserved");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(refresh).toHaveBeenCalled();
  });

  it("следующая удачная смена убирает ошибку", async () => {
    setItemStatus
      .mockResolvedValueOnce({ error: "Предмет не найден — обновите страницу." })
      .mockResolvedValueOnce({ ok: true });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, slug: "vaza", title: "Ваза", status: "draft" })));
    await choose("in_stock");
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    await choose("in_stock");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(select().value).toBe("in_stock");
  });
});
