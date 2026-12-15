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

const VERSION = "2026-12-15T12:30:01.123456+00:00";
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
  vi.restoreAllMocks();
});

describe("ItemStatusQuickSelect", () => {
  it("ошибка — список возвращается к прежнему статусу, текст ошибки виден, refresh", async () => {
    setItemStatus.mockResolvedValue({ error: "Не удалось сменить статус. Попробуйте ещё раз." });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "in_stock" })));
    await choose("sold");
    expect(setItemStatus).toHaveBeenCalledWith(ID, "vaza", "sold", VERSION, false);
    expect(select().value).toBe("in_stock");
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toBe("Не удалось сменить статус. Попробуйте ещё раз.");
    expect(alert?.className).toBe("mt-1 text-xs text-red-700");
    expect(refresh).toHaveBeenCalled();
  });

  it("успех — новое значение остаётся, ошибки нет, refresh", async () => {
    setItemStatus.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "in_stock" })));
    await choose("reserved");
    expect(select().value).toBe("reserved");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(refresh).toHaveBeenCalled();
  });

  it("после продажи есть только явный возврат, при отмене запроса нет", async () => {
    const confirmed = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    setItemStatus.mockResolvedValue({ ok: true });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "sold" })));
    expect([...select().options].map((o) => o.text)).toEqual(["Продано", "Вернуть в продажу"]);
    await choose("in_stock");
    expect(select().value).toBe("sold");
    expect(setItemStatus).not.toHaveBeenCalled();
    await choose("in_stock");
    expect(confirmed).toHaveBeenCalledWith(expect.stringContaining("Ваза"));
    expect(setItemStatus).toHaveBeenCalledWith(ID, "vaza", "in_stock", VERSION, true);
  });

  it("по связанному резерву показывает ссылку на заявку", async () => {
    const href = `/admin/inquiries?id=${ID}`;
    setItemStatus.mockResolvedValue({ error: "Резерв по заявке", links: [{ href, label: "Открыть заявку" }] });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "reserved" })));
    await choose("sold");
    expect(select().value).toBe("reserved");
    expect(host.querySelector('[role="alert"] a')?.getAttribute("href")).toBe(href);
  });

  it("показывает фактический статус при конфликте и принимает версию из refresh", async () => {
    setItemStatus.mockResolvedValue({ error: "Карточка изменилась.", conflict: { status: "sold" } });
    const props = { id: ID, slug: "vaza", title: "Ваза" };
    act(() => root.render(createElement(ItemStatusQuickSelect, { ...props, updatedAt: VERSION, status: "in_stock" })));
    await choose("reserved");
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("Продано");
    act(() => root.render(createElement(ItemStatusQuickSelect, { ...props, updatedAt: "2026-12-16T00:00:00Z", status: "sold" })));
    expect(select().value).toBe("sold");
  });

  it("если ответ потерян, просит проверить результат и не повторяет запись", async () => {
    setItemStatus.mockRejectedValue(new Error("network"));
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "in_stock" })));
    await choose("sold");
    expect(select().value).toBe("in_stock");
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("проверьте статус");
    expect(setItemStatus).toHaveBeenCalledTimes(1);
  });

  it("следующая удачная смена убирает ошибку", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    setItemStatus
      .mockResolvedValueOnce({ error: "Предмет не найден — обновите страницу." })
      .mockResolvedValueOnce({ ok: true });
    act(() => root.render(createElement(ItemStatusQuickSelect, { id: ID, updatedAt: VERSION, slug: "vaza", title: "Ваза", status: "draft" })));
    await choose("in_stock");
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    await choose("in_stock");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(select().value).toBe("in_stock");
  });
});
