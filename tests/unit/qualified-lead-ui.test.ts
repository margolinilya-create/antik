// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QualifiedLead } from "@/components/admin/QualifiedLead";
import type { QualificationState } from "@/lib/admin/qualified-lead";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const qualifyInquiry = vi.hoisted(() => vi.fn());
vi.mock("@/app/(admin)/admin/inquiries/qualify", () => ({ qualifyInquiry }));

const id = "72000000-0000-4000-8000-000000000001";
const version = "2026-12-20T08:30:00Z";
let host: HTMLDivElement;
let root: Root;
const button = () => host.querySelector("button")!;
const checkbox = () => host.querySelector("input")!;
const render = (state: QualificationState, auto = false) => {
  act(() => root.render(createElement(QualifiedLead, { state, id, version, auto })));
};

beforeEach(() => {
  qualifyInquiry.mockReset();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(["inactive", "unverified", "sent", "pending", "expired"] as const)("%s не даёт отправить или скачать", state => {
  render(state, true);
  expect(host.querySelector('[role="status"]')?.textContent).toBeTruthy();
  expect(button()).toBeNull();
  expect(checkbox()).toBeNull();
  expect(qualifyInquiry).not.toHaveBeenCalled();
});

it("автоматическая отправка требует подтверждения и защищена от двойного нажатия", async () => {
  qualifyInquiry.mockResolvedValue({ sent: true });
  render("ready", true);
  expect(button().disabled).toBe(true);
  expect(button().textContent).toContain("отправить в Метрику");
  act(() => checkbox().click());
  expect(qualifyInquiry).not.toHaveBeenCalled();
  await act(async () => { button().click(); button().click(); });
  expect(qualifyInquiry).toHaveBeenCalledExactlyOnceWith(id, version, "send");
  expect(host.textContent).toContain("в обработку");
  expect(button()).toBeNull();
});

it("при потере ответа не предлагает повторную отправку", async () => {
  qualifyInquiry.mockRejectedValue(new Error("network"));
  render("ready", true);
  act(() => checkbox().click());
  await act(async () => button().click());
  expect(host.textContent).toContain("Проверьте загрузку");
  expect(button()).toBeNull();
});

it("после конфликта версий предлагает обновить заявку и не продолжает отправку", async () => {
  qualifyInquiry.mockResolvedValue({ error: "Обновите заявку." });
  render("ready", true);
  act(() => checkbox().click());
  await act(async () => button().click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe("Обновите заявку.");
  expect(button()).toBeNull();
  expect(checkbox()).toBeNull();
});

it.each(["ready", "prepared"] as const)("%s скачивает один CSV без BOM, без отправки", async state => {
  const csv = "Yclid,Target,DateTime\r\n123456,lead_cart_qualified,1797778000\r\n";
  qualifyInquiry.mockResolvedValue({ csv: "\uFEFF" + csv });
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  const makeUrl = vi.fn<(blob: Blob) => string>().mockReturnValue("blob:local");
  const revoke = vi.fn();
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = makeUrl;
    static revokeObjectURL = revoke;
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(state, state === "prepared");
  if (state === "ready") {
    expect(button().disabled).toBe(true);
    act(() => checkbox().click());
  } else {
    expect(checkbox()).toBeNull();
    expect(button().textContent).toContain("тот же CSV");
  }
  await act(async () => button().click());
  expect(qualifyInquiry).toHaveBeenCalledExactlyOnceWith(id, version, "csv");
  expect(makeUrl.mock.calls[0][0].size).toBe(new TextEncoder().encode(csv).length);
  expect(makeUrl.mock.calls[0][0].type).toBe("text/csv;charset=utf-8");
  expect(click).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain("только один раз");
  expect(host.textContent).not.toContain("123456");
  vi.runOnlyPendingTimers();
  expect(revoke).toHaveBeenCalledWith("blob:local");
});
